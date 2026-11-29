import 'dart:convert';

import 'package:http/http.dart' as http;

/// Real-world sky conditions used to tune the ambient background.
class SkyWeather {
  const SkyWeather({
    required this.cloudiness,
    this.raining = false,
    this.snowing = false,
    this.foggy = false,
    this.clearNight = false,
    this.stormy = false,
  });

  /// 0 = clear sky .. 1 = fully overcast.
  final double cloudiness;
  final bool raining, snowing, foggy, clearNight, stormy;
}

/// Looks up the visitor's approximate location by IP (no permission prompt)
/// and fetches current weather from Open-Meteo (free, keyless, CORS-enabled).
/// Returns null on any failure so the background silently keeps its default
/// look — never block or break the page for a weather cameo.
class SkyWeatherService {
  static Future<SkyWeather?> fetch() async {
    try {
      final locRes = await http
          .get(Uri.parse('https://ipwho.is/'))
          .timeout(const Duration(seconds: 6));
      final loc = jsonDecode(locRes.body) as Map<String, dynamic>;
      if (loc['success'] != true) return null;
      final lat = loc['latitude'], lon = loc['longitude'];
      final wxRes = await http
          .get(Uri.parse('https://api.open-meteo.com/v1/forecast'
              '?latitude=$lat&longitude=$lon&current=weather_code,is_day'))
          .timeout(const Duration(seconds: 6));
      final current = (jsonDecode(wxRes.body)
          as Map<String, dynamic>)['current'] as Map<String, dynamic>;
      final code = (current['weather_code'] as num).toInt();
      final isDay = (current['is_day'] as num).toInt() == 1;
      return _fromWmo(code, isDay);
    } catch (_) {
      return null;
    }
  }

  // WMO weather interpretation codes: https://open-meteo.com/en/docs
  static SkyWeather _fromWmo(int code, bool isDay) {
    if (code == 0) return SkyWeather(cloudiness: 0.1, clearNight: !isDay);
    if (code == 1) return const SkyWeather(cloudiness: 0.3);
    if (code == 2) return const SkyWeather(cloudiness: 0.55);
    if (code == 3) return const SkyWeather(cloudiness: 0.85);
    if (code == 45 || code == 48) {
      return const SkyWeather(cloudiness: 0.6, foggy: true);
    }
    if ((code >= 71 && code <= 77) || code == 85 || code == 86) {
      return const SkyWeather(cloudiness: 0.7, snowing: true);
    }
    if (code >= 95) {
      return const SkyWeather(cloudiness: 0.95, raining: true, stormy: true);
    }
    if (code >= 51) return const SkyWeather(cloudiness: 0.75, raining: true);
    return const SkyWeather(cloudiness: 0.45);
  }
}
