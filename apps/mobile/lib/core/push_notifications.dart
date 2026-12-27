import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'auth_store.dart';

/// Bir push bildirimine dokunulduğunda hangi sekmeye gidilmesi gerektiğini
/// taşıyan basit bir sinyal — `RootTabs` bunu dinler. Şu an tek değer
/// `"attendance"` (Puantaj yevmiye hatırlatması); ileride başka bildirim
/// türleri eklenirse başka değerler eklenebilir.
final ValueNotifier<String?> pendingDeepLink = ValueNotifier<String?>(null);

/// Firebase Cloud Messaging kurulumunu ve cihaz token kaydını yönetir.
/// Firebase projesi henüz kurulmamışsa (google-services.json /
/// GoogleService-Info.plist yoksa) `Firebase.initializeApp()` hata fırlatır —
/// bu durumda sessizce vazgeçilir, uygulamanın geri kalanı bundan etkilenmez.
class PushNotifications {
  static bool _firebaseReady = false;
  static AuthStore? _authStore;

  /// Oturum açmış her kullanıcı için çağrılmalı (ör. giriş sonrası ya da
  /// uygulama zaten oturumlu açıldığında) — aynı kullanıcı için birden fazla
  /// çağrılması güvenlidir (idempotent).
  static Future<void> init(AuthStore authStore) async {
    _authStore = authStore;

    if (!_firebaseReady) {
      try {
        await Firebase.initializeApp();
        _firebaseReady = true;
        _wireMessageHandlers();
      } catch (e) {
        debugPrint('Firebase başlatılamadı (henüz kurulmamış olabilir): $e');
        return;
      }
    }

    try {
      await FirebaseMessaging.instance.requestPermission();
    } catch (e) {
      debugPrint('Bildirim izni istenemedi: $e');
    }

    await _registerToken(authStore);
  }

  static void _wireMessageHandlers() {
    // Not: `register()`/`onRegistered`, backend'de hâlâ yaygın olarak
    // desteklenmeyen yeni bir "Firebase Installation ID" tabanlı gönderim
    // modeline geçiyor — backend tarafı klasik FCM token'ı beklediği için
    // bilerek klasik (ama hâlâ tam işlevsel) token API'si kullanılıyor.
    // ignore: deprecated_member_use
    FirebaseMessaging.instance.onTokenRefresh.listen((_) {
      final authStore = _authStore;
      if (authStore != null) _registerToken(authStore);
    });
    FirebaseMessaging.onMessageOpenedApp.listen(_handleMessage);
    FirebaseMessaging.instance.getInitialMessage().then((message) {
      if (message != null) _handleMessage(message);
    });
  }

  static void _handleMessage(RemoteMessage message) {
    if (message.data['type'] == 'attendance_reminder') {
      pendingDeepLink.value = 'attendance';
    }
  }

  static Future<void> _registerToken(AuthStore authStore) async {
    try {
      // ignore: deprecated_member_use
      final token = await FirebaseMessaging.instance.getToken();
      if (token == null) return;
      await authStore.authorizedPost('/notifications/device-token', body: {
        'token': token,
        'platform': defaultTargetPlatform == TargetPlatform.iOS ? 'ios' : 'android',
      });
    } catch (e) {
      debugPrint('Cihaz token kaydı başarısız: $e');
    }
  }
}
