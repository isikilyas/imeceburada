import 'dart:convert';
import 'package:flutter/foundation.dart' show kReleaseMode;
import 'package:http/http.dart' as http;

/// API taban adresi. Fiziksel cihaz/emülatörde localhost farklı anlamlara gelir:
/// - Android emülatör: 10.0.2.2
/// - iOS simülatör: localhost
/// Çalıştırırken override etmek için: flutter run --dart-define=API_BASE_URL=http://10.0.2.2:3001/api
///
/// Release derlemesi (mağaza yapıları) --dart-define unutulsa bile production
/// API'sine gider; debug/profile derlemeleri localhost'ta kalır.
const String _defaultBaseUrl = kReleaseMode
    ? 'https://api.imeceburada.com/api'
    : 'http://localhost:3001/api';

class ApiException implements Exception {
  final int statusCode;
  final String message;
  ApiException(this.statusCode, this.message);

  @override
  String toString() => message;
}

class ApiClient {
  ApiClient({String? baseUrl})
      : baseUrl = baseUrl ??
            const String.fromEnvironment('API_BASE_URL',
                defaultValue: _defaultBaseUrl);

  final String baseUrl;

  /// API köküne göre dönen göreli yol tabanlı resim URL'lerini (örn. photoUrl)
  /// tam adrese çevirmek için — baseUrl'deki '/api' son ekini çıkarır.
  String get origin => baseUrl.endsWith('/api') ? baseUrl.substring(0, baseUrl.length - 4) : baseUrl;

  Future<dynamic> uploadMultipart(
    String path, {
    required String fieldName,
    required List<int> bytes,
    required String filename,
    String? accessToken,
  }) async {
    final uri = Uri.parse('$baseUrl$path');
    final request = http.MultipartRequest('POST', uri);
    if (accessToken != null) request.headers['Authorization'] = 'Bearer $accessToken';
    request.files.add(http.MultipartFile.fromBytes(fieldName, bytes, filename: filename));
    final streamed = await request.send();
    final response = await http.Response.fromStream(streamed);
    return _handle(response);
  }

  /// [files], her biri `(bytes, filename)` çifti olan birden fazla dosyayı
  /// AYNI form alanı adı (ör. "photos") altında tek istekte yükler.
  Future<dynamic> uploadMultipartFiles(
    String path, {
    required String fieldName,
    required List<(List<int> bytes, String filename)> files,
    String? accessToken,
  }) async {
    final uri = Uri.parse('$baseUrl$path');
    final request = http.MultipartRequest('POST', uri);
    if (accessToken != null) request.headers['Authorization'] = 'Bearer $accessToken';
    for (final (bytes, filename) in files) {
      request.files.add(http.MultipartFile.fromBytes(fieldName, bytes, filename: filename));
    }
    final streamed = await request.send();
    final response = await http.Response.fromStream(streamed);
    return _handle(response);
  }

  Future<dynamic> get(String path,
      {Map<String, String>? query, String? accessToken}) async {
    final uri = Uri.parse('$baseUrl$path').replace(queryParameters: query);
    final response = await http.get(
      uri,
      headers: {
        'Content-Type': 'application/json',
        if (accessToken != null) 'Authorization': 'Bearer $accessToken',
      },
    );
    return _handle(response);
  }

  /// JSON parse etmeden ikili (binary) gövde döner — PDF özgeçmiş indirme gibi
  /// durumlar için; web'deki apiFetchBlob ile aynı amaç.
  Future<List<int>> getBytes(String path, {String? accessToken}) async {
    final uri = Uri.parse('$baseUrl$path');
    final response = await http.get(
      uri,
      headers: {
        if (accessToken != null) 'Authorization': 'Bearer $accessToken',
      },
    );
    if (response.statusCode >= 200 && response.statusCode < 300) {
      return response.bodyBytes;
    }
    throw ApiException(response.statusCode, 'Bir hata oluştu');
  }

  Future<dynamic> post(String path,
      {Map<String, dynamic>? body, String? accessToken}) async {
    final uri = Uri.parse('$baseUrl$path');
    final response = await http.post(
      uri,
      headers: {
        'Content-Type': 'application/json',
        if (accessToken != null) 'Authorization': 'Bearer $accessToken',
      },
      body: body != null ? jsonEncode(body) : null,
    );
    return _handle(response);
  }

  Future<dynamic> put(String path,
      {Map<String, dynamic>? body, String? accessToken}) async {
    final uri = Uri.parse('$baseUrl$path');
    final response = await http.put(
      uri,
      headers: {
        'Content-Type': 'application/json',
        if (accessToken != null) 'Authorization': 'Bearer $accessToken',
      },
      body: body != null ? jsonEncode(body) : null,
    );
    return _handle(response);
  }

  Future<dynamic> patch(String path,
      {Map<String, dynamic>? body, String? accessToken}) async {
    final uri = Uri.parse('$baseUrl$path');
    final response = await http.patch(
      uri,
      headers: {
        'Content-Type': 'application/json',
        if (accessToken != null) 'Authorization': 'Bearer $accessToken',
      },
      body: body != null ? jsonEncode(body) : null,
    );
    return _handle(response);
  }

  Future<dynamic> delete(String path,
      {Map<String, dynamic>? body, String? accessToken}) async {
    final uri = Uri.parse('$baseUrl$path');
    final response = await http.delete(
      uri,
      headers: {
        'Content-Type': 'application/json',
        if (accessToken != null) 'Authorization': 'Bearer $accessToken',
      },
      body: body != null ? jsonEncode(body) : null,
    );
    return _handle(response);
  }

  dynamic _handle(http.Response response) {
    if (response.statusCode >= 200 && response.statusCode < 300) {
      if (response.body.isEmpty) return null;
      return jsonDecode(utf8.decode(response.bodyBytes));
    }
    String message = 'Bir hata oluştu';
    try {
      final decoded = jsonDecode(utf8.decode(response.bodyBytes));
      if (decoded is Map && decoded['message'] != null) {
        final m = decoded['message'];
        message = m is List ? m.join(', ') : m.toString();
      }
    } catch (_) {
      // gövde JSON değilse varsayılan mesaj kullanılır
    }
    throw ApiException(response.statusCode, message);
  }
}
