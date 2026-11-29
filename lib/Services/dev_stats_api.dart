import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:http/http.dart' as http;

const String kGithubUsername = 'atharvajagtap112';
const String kLeetcodeUsername = '_Heyatharva';

// CORS-enabled proxy for leetcode.com/graphql (browsers can't call it directly).
// Own Cloudflare Worker — source in leetcode-proxy.worker.js at the repo root.
const String _kLeetcodeProxy = 'https://leetcode-proxy.atharvacjagtap2005.workers.dev';

class ContributionDay {
  ContributionDay({required this.date, required this.count, required this.level});
  final DateTime date;
  final int count;
  final int level; // 0..4
}

class GitHubStats {
  GitHubStats({
    required this.publicRepos,
    required this.followers,
    required this.totalContributions,
    required this.days,
  });
  final int publicRepos;
  final int followers;
  final int totalContributions;
  final List<ContributionDay> days; // chronological, last year
}

class LeetCodeStats {
  LeetCodeStats({
    required this.totalSolved,
    required this.easySolved,
    required this.totalEasy,
    required this.mediumSolved,
    required this.totalMedium,
    required this.hardSolved,
    required this.totalHard,
    required this.ranking,
    required this.currentStreak,
    required this.activeDays,
  });
  final int totalSolved;
  final int easySolved;
  final int totalEasy;
  final int mediumSolved;
  final int totalMedium;
  final int hardSolved;
  final int totalHard;
  final int ranking;
  final int currentStreak;
  final int activeDays;
}

class DevStatsApiService {
  /// GitHub profile numbers (repos, followers) — official REST API, CORS-friendly.
  static Future<Map<String, int>?> fetchGithubProfile() async {
    try {
      final res = await http.get(
        Uri.parse('https://api.github.com/users/$kGithubUsername'),
        headers: const {'accept': 'application/vnd.github+json'},
      );
      if (res.statusCode != 200) return null;
      final json = jsonDecode(res.body);
      return {
        'repos': (json['public_repos'] as num?)?.toInt() ?? 0,
        'followers': (json['followers'] as num?)?.toInt() ?? 0,
      };
    } catch (e) {
      debugPrint('GitHub profile fetch failed: $e');
      return null;
    }
  }

  /// Contribution calendar for the rolling last year (CORS-friendly mirror of
  /// the GitHub contribution graph).
  static Future<GitHubStats?> fetchGithubStats() async {
    try {
      final profileFuture = fetchGithubProfile();
      final res = await http.get(Uri.parse(
          'https://github-contributions-api.jogruber.de/v4/$kGithubUsername?y=last'));
      if (res.statusCode != 200) return null;
      final json = jsonDecode(res.body);

      final days = <ContributionDay>[];
      for (final c in (json['contributions'] as List)) {
        days.add(ContributionDay(
          date: DateTime.parse(c['date']),
          count: (c['count'] as num).toInt(),
          level: (c['level'] as num).toInt(),
        ));
      }
      days.sort((a, b) => a.date.compareTo(b.date));

      final total =
          ((json['total'] as Map?)?['lastYear'] as num?)?.toInt() ??
              days.fold<int>(0, (sum, d) => sum + d.count);

      final profile = await profileFuture;
      return GitHubStats(
        publicRepos: profile?['repos'] ?? 0,
        followers: profile?['followers'] ?? 0,
        totalContributions: total,
        days: days,
      );
    } catch (e) {
      debugPrint('GitHub stats fetch failed: $e');
      return null;
    }
  }

  /// LeetCode stats. On web, leetcode.com/graphql is blocked by CORS, so we
  /// go through a public proxy API. On mobile/desktop we query LeetCode's
  /// GraphQL directly (same approach as the LeetStreak app).
  static Future<LeetCodeStats?> fetchLeetCodeStats() async {
    // On web, leetcode.com/graphql is CORS-blocked — proxy only, no fallback.
    if (kIsWeb) return _fetchLeetCodeViaProxy();
    return await _fetchLeetCodeGraphql() ?? _fetchLeetCodeViaProxy();
  }

  /// Just the submission calendar (unix-seconds string -> count), for the
  /// heatmap. Same CORS-aware routing as fetchLeetCodeStats.
  static Future<Map<String, int>?> fetchLeetCodeCalendar() async {
    if (kIsWeb) return _leetCodeCalendarViaProxy();
    return await _leetCodeCalendarViaGraphql() ?? _leetCodeCalendarViaProxy();
  }

  static Future<Map<String, int>?> _leetCodeCalendarViaProxy() async {
    try {
      final res = await http.get(
          Uri.parse('$_kLeetcodeProxy/userProfile/$kLeetcodeUsername'));
      if (res.statusCode != 200) return null;
      final json = jsonDecode(res.body);
      final raw = json['submissionCalendar'];
      if (raw is! Map) return null;
      return raw.map((k, v) => MapEntry('$k', (v as num).toInt()));
    } catch (e) {
      debugPrint('LeetCode calendar proxy failed: $e');
      return null;
    }
  }

  static Future<Map<String, int>?> _leetCodeCalendarViaGraphql() async {
    final stats = await _fetchLeetCodeGraphqlRaw();
    return stats;
  }

  static Future<Map<String, int>?> _fetchLeetCodeGraphqlRaw() async {
    try {
      final now = DateTime.now().toUtc();
      final res = await http.post(
        Uri.parse('https://leetcode.com/graphql'),
        headers: const {
          'content-type': 'application/json',
          'accept': 'application/json',
        },
        body: jsonEncode({
          'operationName': 'UserCal',
          'variables': {'username': kLeetcodeUsername, 'year': now.year},
          'query':
              'query UserCal(\$username: String!, \$year: Int) { matchedUser(username: \$username) { userCalendar(year: \$year) { submissionCalendar } } }',
        }),
      );
      if (res.statusCode != 200) return null;
      final json = jsonDecode(res.body);
      final sc =
          json['data']?['matchedUser']?['userCalendar']?['submissionCalendar'];
      if (sc is! String || sc.isEmpty) return null;
      return (jsonDecode(sc) as Map)
          .map((k, v) => MapEntry('$k', (v as num).toInt()));
    } catch (e) {
      debugPrint('LeetCode calendar graphql failed: $e');
      return null;
    }
  }

  static Future<LeetCodeStats?> _fetchLeetCodeViaProxy() async {
    try {
      final res = await http.get(
          Uri.parse('$_kLeetcodeProxy/userProfile/$kLeetcodeUsername'));
      if (res.statusCode != 200) return null;
      final json = jsonDecode(res.body);
      if (json['totalSolved'] == null) return null;

      final calendar = <String, int>{};
      final rawCal = json['submissionCalendar'];
      if (rawCal is Map) {
        rawCal.forEach((k, v) => calendar['$k'] = (v as num).toInt());
      }
      final streak = _currentStreak(calendar);

      return LeetCodeStats(
        totalSolved: (json['totalSolved'] as num).toInt(),
        easySolved: (json['easySolved'] as num?)?.toInt() ?? 0,
        totalEasy: (json['totalEasy'] as num?)?.toInt() ?? 0,
        mediumSolved: (json['mediumSolved'] as num?)?.toInt() ?? 0,
        totalMedium: (json['totalMedium'] as num?)?.toInt() ?? 0,
        hardSolved: (json['hardSolved'] as num?)?.toInt() ?? 0,
        totalHard: (json['totalHard'] as num?)?.toInt() ?? 0,
        ranking: (json['ranking'] as num?)?.toInt() ?? 0,
        currentStreak: streak,
        activeDays: calendar.values.where((c) => c > 0).length,
      );
    } catch (e) {
      debugPrint('LeetCode proxy fetch failed: $e');
      return null;
    }
  }

  static Future<LeetCodeStats?> _fetchLeetCodeGraphql() async {
    try {
      final res = await http.post(
        Uri.parse('https://leetcode.com/graphql'),
        headers: const {
          'content-type': 'application/json',
          'accept': 'application/json',
        },
        body: jsonEncode({
          'operationName': 'UserStats',
          'variables': {'username': kLeetcodeUsername},
          'query': '''
query UserStats(\$username: String!) {
  allQuestionsCount { difficulty count }
  matchedUser(username: \$username) {
    profile { ranking }
    submitStatsGlobal { acSubmissionNum { difficulty count } }
    userCalendar { submissionCalendar streak totalActiveDays }
  }
}
''',
        }),
      );
      if (res.statusCode != 200) return null;
      final json = jsonDecode(res.body);
      final matched = json['data']?['matchedUser'];
      if (matched == null) return null;

      int solved(String difficulty) {
        final list = matched['submitStatsGlobal']['acSubmissionNum'] as List;
        return (list.firstWhere((e) => e['difficulty'] == difficulty,
                orElse: () => {'count': 0})['count'] as num)
            .toInt();
      }

      int totalQ(String difficulty) {
        final list = json['data']['allQuestionsCount'] as List;
        return (list.firstWhere((e) => e['difficulty'] == difficulty,
                orElse: () => {'count': 0})['count'] as num)
            .toInt();
      }

      final calendar = <String, int>{};
      final sc = matched['userCalendar']?['submissionCalendar'];
      if (sc is String && sc.isNotEmpty) {
        (jsonDecode(sc) as Map)
            .forEach((k, v) => calendar['$k'] = (v as num).toInt());
      }

      return LeetCodeStats(
        totalSolved: solved('All'),
        easySolved: solved('Easy'),
        totalEasy: totalQ('Easy'),
        mediumSolved: solved('Medium'),
        totalMedium: totalQ('Medium'),
        hardSolved: solved('Hard'),
        totalHard: totalQ('Hard'),
        ranking: (matched['profile']?['ranking'] as num?)?.toInt() ?? 0,
        currentStreak: _currentStreak(calendar),
        activeDays:
            (matched['userCalendar']?['totalActiveDays'] as num?)?.toInt() ??
                calendar.values.where((c) => c > 0).length,
      );
    } catch (e) {
      debugPrint('LeetCode graphql fetch failed: $e');
      return null;
    }
  }

  /// Consecutive active days ending today (or yesterday if today has no
  /// submissions yet). Calendar keys are UTC-midnight unix timestamps.
  static int _currentStreak(Map<String, int> calendar) {
    if (calendar.isEmpty) return 0;
    final active = <int>{};
    calendar.forEach((k, v) {
      if (v > 0) {
        final ts = int.tryParse(k);
        if (ts != null) {
          final d = DateTime.fromMillisecondsSinceEpoch(ts * 1000, isUtc: true);
          active.add(DateTime.utc(d.year, d.month, d.day).millisecondsSinceEpoch);
        }
      }
    });
    final now = DateTime.now().toUtc();
    var day = DateTime.utc(now.year, now.month, now.day);
    // Streak survives if today is still pending.
    if (!active.contains(day.millisecondsSinceEpoch)) {
      day = day.subtract(const Duration(days: 1));
    }
    var streak = 0;
    while (active.contains(day.millisecondsSinceEpoch) && streak < 3650) {
      streak++;
      day = day.subtract(const Duration(days: 1));
    }
    return streak;
  }
}
