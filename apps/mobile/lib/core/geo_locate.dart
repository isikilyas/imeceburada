import 'dart:convert';
import 'package:geolocator/geolocator.dart';
import 'package:http/http.dart' as http;
import 'constants.dart';

/// "İ"/"I" gibi Türkçe'ye özel büyük/küçük harf kurallarını doğru uygulayan
/// normalize — web tarafındaki `normalizeForMatch` ile aynı amaç.
String _normalizeForMatch(String value) {
  final collapsed = value.trim().replaceAll(RegExp(r'\s+'), ' ');
  return collapsed.replaceAll('İ', 'i').replaceAll('I', 'ı').toLowerCase();
}

List<String> _bigrams(String normalized) {
  if (normalized.length < 2) return normalized.isEmpty ? [] : [normalized];
  return List.generate(normalized.length - 1, (i) => normalized.substring(i, i + 2));
}

/// Dice katsayısı (karakter ikilileri üzerinden) — web'deki `stringSimilarity` ile aynı algoritma.
double _stringSimilarity(String a, String b) {
  final normA = _normalizeForMatch(a);
  final normB = _normalizeForMatch(b);
  if (normA == normB) return 1;

  final gramsA = _bigrams(normA);
  final gramsB = _bigrams(normB);
  if (gramsA.isEmpty || gramsB.isEmpty) return 0;

  final counts = <String, int>{};
  for (final g in gramsA) {
    counts[g] = (counts[g] ?? 0) + 1;
  }

  var matches = 0;
  for (final g in gramsB) {
    final remaining = counts[g] ?? 0;
    if (remaining > 0) {
      matches++;
      counts[g] = remaining - 1;
    }
  }
  return (2 * matches) / (gramsA.length + gramsB.length);
}

const _matchThreshold = 0.6;

String? _bestMatch(String candidate, List<String> options) {
  if (candidate.isEmpty) return null;
  String? bestOption;
  var bestScore = 0.0;
  for (final option in options) {
    final score = _stringSimilarity(candidate, option);
    if (bestOption == null || score > bestScore) {
      bestOption = option;
      bestScore = score;
    }
  }
  return bestOption != null && bestScore >= _matchThreshold ? bestOption : null;
}

class DetectedLocation {
  final double lat;
  final double lng;
  final String? province;
  final String? district;

  DetectedLocation({required this.lat, required this.lng, this.province, this.district});
}

/// Konum servisleri açık ve izin verilmişse GPS konumunu alıp (web'deki aynı
/// ücretsiz/API-keysiz BigDataCloud reverse-geocode servisiyle) il/ilçeye
/// çevirir. İzin yoksa/servis kapalıysa/hata olursa sessizce null döner —
/// çağıran taraf formu tamamen manüel bırakır.
Future<DetectedLocation?> detectCurrentLocation() async {
  try {
    final serviceEnabled = await Geolocator.isLocationServiceEnabled();
    if (!serviceEnabled) return null;

    var permission = await Geolocator.checkPermission();
    if (permission == LocationPermission.denied) {
      permission = await Geolocator.requestPermission();
    }
    if (permission == LocationPermission.denied || permission == LocationPermission.deniedForever) {
      return null;
    }

    final position = await Geolocator.getCurrentPosition(
      locationSettings: const LocationSettings(accuracy: LocationAccuracy.medium, timeLimit: Duration(seconds: 5)),
    );

    final url = Uri.parse(
      'https://api.bigdatacloud.net/data/reverse-geocode-client'
      '?latitude=${position.latitude}&longitude=${position.longitude}&localityLanguage=tr',
    );
    final res = await http.get(url).timeout(const Duration(seconds: 5));
    if (res.statusCode != 200) {
      return DetectedLocation(lat: position.latitude, lng: position.longitude);
    }
    final data = jsonDecode(res.body) as Map<String, dynamic>;
    final province = _bestMatch((data['principalSubdivision'] as String?) ?? '', turkishProvinces);
    final district = province != null
        ? _bestMatch((data['locality'] as String?) ?? (data['city'] as String?) ?? '', districtsByProvince[province] ?? const [])
        : null;

    return DetectedLocation(lat: position.latitude, lng: position.longitude, province: province, district: district);
  } catch (_) {
    return null;
  }
}
