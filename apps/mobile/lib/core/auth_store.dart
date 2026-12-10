import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../models/auth.dart';
import 'api_client.dart';

const _storageKey = 'imeceburada.auth';
const _secureStorage = FlutterSecureStorage();

/// Kimlik doğrulama durumunu tutan basit bir ChangeNotifier — Provider ile
/// widget ağacına sağlanır (bkz. main.dart).
class AuthStore extends ChangeNotifier {
  AuthStore(this._api);

  final ApiClient _api;
  AuthSession? _session;
  bool isLoading = true;

  AuthSession? get session => _session;
  AuthUser? get user => _session?.user;
  bool get isAuthenticated => _session != null;
  String get apiOrigin => _api.origin;

  Future<void> init() async {
    try {
      // Güvenli depo/SharedPreferences bazı cihazlarda (ör. Android Keystore
      // sorunları) ya da platform eklentisi hiç kayıtlı değilse (ör. widget
      // testleri) hiç sonuçlanmadan askıda kalabilir — tüm geri yükleme akışını
      // tek bir süre aşımıyla sınırlandırıp oturumsuz devam ediyoruz, aksi halde
      // isLoading sonsuza kadar true kalır ve ona bağlı her ekran kilitlenir.
      await _restoreSession().timeout(const Duration(seconds: 3));
    } catch (_) {
      // Depo okunamazsa ya da süre aşımına uğrarsa oturumsuz devam et.
    }
    isLoading = false;
    notifyListeners();
  }

  Future<void> _restoreSession() async {
    var raw = await _secureStorage.read(key: _storageKey);
    if (raw == null) {
      // Eski sürümlerde token'lar SharedPreferences'ta düz metin saklanıyordu.
      // Varsa bir kereliğine güvenli depolamaya taşı ve eski kopyayı sil.
      final prefs = await SharedPreferences.getInstance();
      final legacyRaw = prefs.getString(_storageKey);
      if (legacyRaw != null) {
        raw = legacyRaw;
        await _secureStorage.write(key: _storageKey, value: legacyRaw);
        await prefs.remove(_storageKey);
      }
    }
    if (raw != null) {
      try {
        _session = AuthSession.fromStorageJson(jsonDecode(raw) as Map<String, dynamic>);
      } catch (_) {
        await _secureStorage.delete(key: _storageKey);
      }
    }
  }

  Future<void> _persist(AuthSession? session) async {
    _session = session;
    if (session != null) {
      await _secureStorage.write(key: _storageKey, value: jsonEncode(session.toStorageJson()));
    } else {
      await _secureStorage.delete(key: _storageKey);
    }
    notifyListeners();
  }

  /// [identifier] e-posta ya da telefon numarası olabilir.
  Future<void> login({required String identifier, required String password}) async {
    final json = await _api.post('/auth/login', body: {'identifier': identifier, 'password': password});
    await _persist(AuthSession.fromAuthResponseJson(json as Map<String, dynamic>));
  }

  Future<void> registerCandidate({
    required String email,
    required String password,
    required String fullName,
    required String city,
    String? district,
    required String phone,
    required String accountCategory,
    int? expectedSalaryMin,
  }) async {
    final json = await _api.post('/auth/register/candidate', body: {
      'email': email,
      'password': password,
      'fullName': fullName,
      'city': city,
      if (district != null && district.isNotEmpty) 'district': district,
      'phone': phone,
      'accountCategory': accountCategory,
      if (expectedSalaryMin != null) 'expectedSalaryMin': expectedSalaryMin,
    });
    await _persist(AuthSession.fromAuthResponseJson(json as Map<String, dynamic>));
  }

  Future<void> registerCompany({
    required String email,
    required String password,
    required String companyName,
    required String city,
    String? district,
    required String phone,
    required String accountCategory,
  }) async {
    final json = await _api.post('/auth/register/company', body: {
      'email': email,
      'password': password,
      'companyName': companyName,
      'city': city,
      if (district != null && district.isNotEmpty) 'district': district,
      'phone': phone,
      'accountCategory': accountCategory,
    });
    await _persist(AuthSession.fromAuthResponseJson(json as Map<String, dynamic>));
  }

  Future<void> registerSupplier({
    required String email,
    required String password,
    required String companyName,
    required String city,
    String? district,
    List<String>? supplyCategories,
    required String phone,
    required String accountCategory,
  }) async {
    final json = await _api.post('/auth/register/supplier', body: {
      'email': email,
      'password': password,
      'companyName': companyName,
      'city': city,
      if (district != null && district.isNotEmpty) 'district': district,
      if (supplyCategories != null && supplyCategories.isNotEmpty) 'supplyCategories': supplyCategories,
      'phone': phone,
      'accountCategory': accountCategory,
    });
    await _persist(AuthSession.fromAuthResponseJson(json as Map<String, dynamic>));
  }

  Future<void> registerSubcontractor({
    required String email,
    required String password,
    required String companyName,
    required String city,
    String? district,
    required List<String> tradeCategories,
    String? description,
    required String phone,
    required String accountCategory,
  }) async {
    final json = await _api.post('/auth/register/subcontractor', body: {
      'email': email,
      'password': password,
      'companyName': companyName,
      'city': city,
      if (district != null && district.isNotEmpty) 'district': district,
      'tradeCategories': tradeCategories,
      if (description != null && description.isNotEmpty) 'description': description,
      'phone': phone,
      'accountCategory': accountCategory,
    });
    await _persist(AuthSession.fromAuthResponseJson(json as Map<String, dynamic>));
  }

  Future<void> logout() async {
    await _persist(null);
  }

  /// Hesabı ve tüm verilerini kalıcı olarak siler. Başarılı olursa oturumu
  /// da otomatik kapatır (sunucu tarafında hesap zaten yok olduğu için ayrıca
  /// logout isteği atmaya gerek yok).
  Future<void> deleteAccount({required String password}) async {
    await authorizedDelete('/users/me', body: {'password': password});
    await _persist(null);
  }

  /// Erişim token'ı süresi dolmuşsa refresh token ile bir kez daha dener,
  /// ardından [call]'ı güncel access token ile çalıştırır. get/post/patch/delete
  /// yardımcıları bu ortak yeniden deneme mantığını paylaşır.
  Future<dynamic> _withRefresh(Future<dynamic> Function(String accessToken) call) async {
    final current = _session;
    if (current == null) throw ApiException(401, 'Oturum açmanız gerekiyor');
    try {
      return await call(current.accessToken);
    } on ApiException catch (e) {
      if (e.statusCode != 401) rethrow;
      try {
        final refreshed = await _api.post('/auth/refresh', body: {'refreshToken': current.refreshToken});
        final refreshedMap = refreshed as Map<String, dynamic>;
        final nextSession = current.copyWithTokens(
          accessToken: refreshedMap['accessToken'] as String,
          refreshToken: refreshedMap['refreshToken'] as String,
        );
        await _persist(nextSession);
        return await call(nextSession.accessToken);
      } on ApiException {
        // Refresh token da geçersiz/süresi dolmuş — oturum gerçekten bitmiş.
        // Ham backend hatasını göstermek yerine oturumu kapatıp girişe yönlendirecek
        // temiz bir mesaj ver.
        await _persist(null);
        throw ApiException(401, 'Oturumunuzun süresi doldu, lütfen tekrar giriş yapın');
      }
    }
  }

  Future<dynamic> authorizedGet(String path, {Map<String, String>? query}) =>
      _withRefresh((token) => _api.get(path, query: query, accessToken: token));

  Future<List<int>> authorizedGetBytes(String path) async =>
      (await _withRefresh((token) => _api.getBytes(path, accessToken: token))) as List<int>;

  Future<dynamic> authorizedPost(String path, {Map<String, dynamic>? body}) =>
      _withRefresh((token) => _api.post(path, body: body, accessToken: token));

  Future<dynamic> authorizedPut(String path, {Map<String, dynamic>? body}) =>
      _withRefresh((token) => _api.put(path, body: body, accessToken: token));

  Future<dynamic> authorizedPatch(String path, {Map<String, dynamic>? body}) =>
      _withRefresh((token) => _api.patch(path, body: body, accessToken: token));

  Future<dynamic> authorizedDelete(String path, {Map<String, dynamic>? body}) =>
      _withRefresh((token) => _api.delete(path, body: body, accessToken: token));

  Future<dynamic> authorizedUpload(
    String path, {
    required String fieldName,
    required List<int> bytes,
    required String filename,
  }) =>
      _withRefresh(
        (token) => _api.uploadMultipart(path, fieldName: fieldName, bytes: bytes, filename: filename, accessToken: token),
      );

  Future<dynamic> authorizedUploadMultiple(
    String path, {
    required String fieldName,
    required List<(List<int> bytes, String filename)> files,
  }) =>
      _withRefresh(
        (token) => _api.uploadMultipartFiles(path, fieldName: fieldName, files: files, accessToken: token),
      );
}
