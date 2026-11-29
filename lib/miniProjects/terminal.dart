import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:portfolio/Providers/current_state.dart';
import 'package:portfolio/Screen/phone_home_screen.dart';
import 'package:portfolio/const/data.dart';
import 'package:portfolio/widgets/background/sky_events.dart';
import 'package:provider/provider.dart';

const _green = Color(0xFF39D353);
const _blue = Color(0xFF58A6FF);
const _yellow = Color(0xFFF2CC60);
const _red = Color(0xFFFF7B72);
const _purple = Color(0xFFBC8CFF);
const _fg = Color(0xFFE6EDF3);
const _dim = Color(0xFF8B949E);

class _TermLine {
  _TermLine(this.spans, {this.typewriter = false}) : builder = null;
  _TermLine.widget(this.builder)
      : spans = const [],
        typewriter = false;
  final List<TextSpan> spans;
  final bool typewriter;
  final Widget Function(TextStyle style)? builder;

  /// Set once the type-out finishes so scroll-recycling re-renders it as
  /// static text instead of replaying the animation from scratch.
  bool played = false;
}

class TerminalApp extends StatefulWidget {
  const TerminalApp({super.key});

  @override
  State<TerminalApp> createState() => _TerminalAppState();
}

class _TerminalAppState extends State<TerminalApp> {
  /// Commands offered by Tab autocomplete. Easter eggs (java, mvn, kachow)
  /// are deliberately left out so they stay discoverable, not spoiled.
  static const List<String> _commands = [
    'help', 'whoami', 'skills', 'projects', 'experience', 'education',
    'achievements', 'socials', 'resume', 'github', 'leetcode', 'neofetch',
    'clear', 'date', 'pwd', 'ls', 'exit',
  ];

  final List<_TermLine> _lines = [];
  final TextEditingController _input = TextEditingController();
  final ScrollController _scroll = ScrollController();
  late final FocusNode _focus = FocusNode(onKeyEvent: _handleKey);
  final List<String> _history = [];
  int _historyIndex = -1;

  @override
  void initState() {
    super.initState();
    _banner();
  }

  KeyEventResult _handleKey(FocusNode node, KeyEvent event) {
    if (event is! KeyDownEvent && event is! KeyRepeatEvent) {
      return KeyEventResult.ignored;
    }
    switch (event.logicalKey) {
      case LogicalKeyboardKey.arrowUp:
        _navigateHistory(-1);
        return KeyEventResult.handled;
      case LogicalKeyboardKey.arrowDown:
        _navigateHistory(1);
        return KeyEventResult.handled;
      case LogicalKeyboardKey.tab:
        _autocomplete();
        return KeyEventResult.handled;
    }
    return KeyEventResult.ignored;
  }

  void _setInput(String text) {
    _input.text = text;
    _input.selection = TextSelection.collapsed(offset: text.length);
  }

  void _autocomplete() {
    final prefix = _input.text.trimLeft().toLowerCase();
    if (prefix.isEmpty) return;
    final matches = _commands.where((c) => c.startsWith(prefix)).toList();
    if (matches.isEmpty) return;
    if (matches.length == 1) {
      _setInput(matches.first);
      return;
    }
    final common = _commonPrefix(matches);
    if (common.length > prefix.length) {
      _setInput(common);
    } else {
      _out([
        for (final m in matches) _span(m.padRight(14), color: _green),
        _span('\n'),
      ]);
    }
  }

  String _commonPrefix(List<String> words) {
    var prefix = words.first;
    for (final w in words.skip(1)) {
      while (!w.startsWith(prefix)) {
        prefix = prefix.substring(0, prefix.length - 1);
        if (prefix.isEmpty) return '';
      }
    }
    return prefix;
  }

  @override
  void dispose() {
    _input.dispose();
    _scroll.dispose();
    _focus.dispose();
    super.dispose();
  }

  void _banner() {
    _out([
      _span('  ▄▀█ ░░█\n', color: _purple),
      _span('  █▀█ █▄█  ', color: _purple),
      _span('atharva@portfolio\n', color: _green),
      _span('  ─────────────────────────\n', color: _dim),
    ]);
    _out([
      _span('Welcome to ', color: _fg),
      _span('AtharvaOS Terminal', color: _blue),
      _span(' v2.0\n', color: _fg),
      _span("Type ", color: _dim),
      _span('help', color: _yellow),
      _span(' to see available commands.\n', color: _dim),
    ]);
  }

  TextSpan _span(String text, {Color color = _fg, FontWeight? weight}) {
    return TextSpan(
      text: text,
      style: TextStyle(color: color, fontWeight: weight),
    );
  }

  void _out(List<TextSpan> spans, {bool typewriter = false}) {
    setState(() => _lines.add(_TermLine(spans, typewriter: typewriter)));
    _scrollToBottom();
  }

  void _outWidget(Widget Function(TextStyle style) builder) {
    setState(() => _lines.add(_TermLine.widget(builder)));
    _scrollToBottom();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scroll.hasClients) {
        _scroll.animateTo(
          _scroll.position.maxScrollExtent,
          duration: const Duration(milliseconds: 150),
          curve: Curves.easeOut,
        );
      }
    });
  }

  void _prompt(String cmd) {
    _out([
      _span('atharva@portfolio', color: _green, weight: FontWeight.w600),
      _span(':', color: _fg),
      _span('~', color: _blue),
      _span('\$ ', color: _fg),
      _span(cmd, color: _fg),
    ]);
  }

  void _submit(String raw) {
    final cmd = raw.trim();
    _input.clear();
    _focus.requestFocus();
    if (cmd.isEmpty) return;
    _history.add(cmd);
    _historyIndex = _history.length;
    _prompt(cmd);
    _run(cmd);
  }

  void _run(String raw) {
    final currentState = Provider.of<CurrentState>(context, listen: false);
    final cmd = raw.toLowerCase();
    switch (cmd) {
      case 'help':
        _out([
          _span('Available commands:\n\n', color: _yellow),
          ..._helpRow('whoami', 'who is this guy?'),
          ..._helpRow('skills', 'tech I work with'),
          ..._helpRow('projects', 'things I have built'),
          ..._helpRow('experience', 'where I have worked'),
          ..._helpRow('education', 'where I studied'),
          ..._helpRow('achievements', 'hackathon wins & more'),
          ..._helpRow('socials', 'find me online'),
          ..._helpRow('resume', 'open my resume'),
          ..._helpRow('github', 'open my GitHub'),
          ..._helpRow('leetcode', 'open my LeetCode'),
          ..._helpRow('neofetch', 'system info'),
          ..._helpRow('clear', 'clear the terminal'),
          _span('\nPro tip: try ', color: _dim),
          _span('sudo hire-me\n', color: _red),
          _span('Rumor: this shell runs on the JVM.\n', color: _dim),
          _span('       try ', color: _dim),
          _span('java -version\n', color: _yellow),
        ]);
        break;

      case 'whoami':
        _out([
          _span('Atharva Jagtap', color: _blue, weight: FontWeight.w700),
          _span('  ·  Computer Engineering @ DYPCOE, Pune\n', color: _dim),
          _span('An engineer who builds end-to-end — backend at\n', color: _fg),
          _span('heart (Java · Spring Boot · microservices),\n', color: _fg),
          _span('with React & Flutter on top.\n\n', color: _fg),
          _span('try ', color: _dim),
          _span('skills', color: _green),
          _span(', ', color: _dim),
          _span('projects', color: _green),
          _span(' or ', color: _dim),
          _span('experience', color: _green),
          _span(' for the details.\n', color: _dim),
        ], typewriter: true);
        break;

      case 'skills':
        final names = skills.map((s) => s.skillName).toList();
        _out([
          _span('\$ ls ~/skills\n', color: _dim),
          for (int i = 0; i < names.length; i++)
            _span(
              '${names[i].padRight(18)}${(i + 1) % 3 == 0 ? '\n' : ''}',
              color: [_green, _blue, _yellow, _purple][i % 4],
            ),
          _span('\n'),
        ]);
        break;

      case 'projects':
        _out([
          _span('~/projects (full-stack)\n', color: _yellow, weight: FontWeight.w700),
          for (final p in Data.javaProjects) ...[
            _span('  ▸ ', color: _green),
            _span('${p.title}\n', color: _fg, weight: FontWeight.w600),
            _span('    ${p.techStack.take(5).join(' · ')}\n', color: _dim),
          ],
          _span('\n~/projects (flutter)\n', color: _yellow, weight: FontWeight.w700),
          for (final p in Data.projects) ...[
            _span('  ▸ ', color: _green),
            _span('${p.title}\n', color: _fg, weight: FontWeight.w600),
            _span('    ${p.techStack.join(' · ')}\n', color: _dim),
          ],
          _span('\nOpen the '),
          _span('Projects', color: _blue),
          _span(' app for full details.\n', color: _dim),
        ]);
        break;

      case 'experience':
        _out([
          for (final job in jobExperiences) ...[
            _span('▸ ${job.title}', color: _blue, weight: FontWeight.w700),
            _span(' @ ${job.company}\n', color: _fg),
            _span('  ${job.startDate} — ${job.endDate} · ${job.location}\n',
                color: _dim),
          ],
          _span('\n'),
        ]);
        break;

      case 'education':
        _out([
          for (final e in education) ...[
            _span('▸ ${e.title}\n', color: _blue, weight: FontWeight.w700),
            _span('  ${e.company}\n', color: _fg),
            _span('  ${e.startDate} — ${e.endDate} · ${e.grade}\n', color: _dim),
          ],
          _span('\n'),
        ]);
        break;

      case 'achievements':
        _out([
          for (final a in achievements) ...[
            _span('🏆 ${a.rank != null ? '#${a.rank} ' : ''}${a.title}\n',
                color: _yellow, weight: FontWeight.w600),
            _span(
                '   ${a.project != null ? '${a.project} · ' : ''}${a.date}${a.org != null ? ' · ${a.org}' : ''}${a.prize != null ? ' · ${a.prize}' : ''}\n',
                color: _dim),
          ],
          _span('\n'),
        ]);
        break;

      case 'socials':
      case 'contact':
        _out([
          _span('GitHub    ', color: _yellow),
          _span('$github\n', color: _blue),
          _span('LinkedIn  ', color: _yellow),
          _span('$linkedIn\n', color: _blue),
          _span('X         ', color: _yellow),
          _span('$twitter\n', color: _blue),
          _span('YouTube   ', color: _yellow),
          _span('$youtubeChannel\n', color: _blue),
          _span('Email     ', color: _yellow),
          _span('$email\n', color: _blue),
        ]);
        break;

      case 'resume':
        _out([_span('Opening resume...\n', color: _green)]);
        currentState.launchInBrowser(resumeLink);
        break;

      case 'github':
        _out([_span('Opening GitHub...\n', color: _green)]);
        currentState.launchInBrowser(github);
        break;

      case 'leetcode':
        _out([_span('Opening LeetCode...\n', color: _green)]);
        currentState.launchInBrowser('https://leetcode.com/u/_Heyatharva/');
        break;

      case 'neofetch':
        _outWidget((style) => _NeofetchArt(style: style));
        break;

      case 'java':
      case 'java -version':
      case 'java --version':
        _out([
          _span('openjdk version "21" LTS\n', color: _fg),
          _span('Atharva Runtime Environment\n', color: _fg),
          _span('(build 21+chai, Pune HotSpot VM)\n', color: _dim),
          _span('\n// write once, love forever ☕\n', color: _green),
        ]);
        break;

      case 'javac':
        _out([
          _span('javac: nothing to compile.\n', color: _fg),
          _span('prod is already perfect.\n', color: _dim),
        ]);
        break;

      case 'psvm':
        _javaHello();
        break;

      case 'spring':
      case 'spring boot':
        _out([
          _span('@SpringBootApplication\n', color: _yellow),
          _span('Started AtharvaApp in 0.042s\n', color: _green),
          _span('(the JVM warmed up years ago)\n', color: _dim),
        ]);
        break;

      case 'coffee':
      case 'chai':
      case 'brew':
        _out([
          _span('brewing java... ', color: _fg),
          _span('████████ done ☕\n', color: _green),
          _span('0 NullPointerExceptions today.\n', color: _dim),
        ], typewriter: true);
        break;

      case 'gc':
        _out([
          _span('System.gc() requested...\n', color: _fg),
          _span('freed 0 bytes.\n', color: _yellow),
          _span('(everything here is a strong reference)\n', color: _dim),
        ]);
        break;

      case 'sudo rm -rf /':
      case 'rm -rf /':
        _out([
          _span("rm: refusing to remove '/'\n", color: _red),
          _span('nice try. this portfolio is\n', color: _fg),
          _span('garbage-collected, not deleted.\n', color: _fg),
        ]);
        break;

      case 'sudo hire-me':
      case 'hire-me':
      case 'sudo hire me':
        _out([
          _span('[sudo] password for recruiter: ', color: _fg),
          _span('********\n', color: _dim),
          _span('Access granted ✔\n', color: _green, weight: FontWeight.w700),
          _span('Initializing onboarding sequence...\n', color: _fg),
          _span('█████████████████████ 100%\n', color: _green),
          _span('Great choice! Reach me at ', color: _fg),
          _span('$email\n', color: _blue),
        ], typewriter: true);
        break;

      case 'fireworks':
      case 'diwali':
        SkyEvents.instance.fireworksUntil = SkyEvents.instance.now + 30;
        _out([
          _span('lighting up the sky... ', color: _fg),
          _span('🎆\n', color: _yellow),
          _span('(watch the sky beside the phone for 30s)\n', color: _dim),
        ], typewriter: true);
        break;

      case 'batsignal':
      case 'batman':
        SkyEvents.instance.batSignalUntil = SkyEvents.instance.now + 30;
        _out([
          _span('Commissioner Gordon is on the Taj roof... ', color: _fg),
          _span('🦇\n', color: _yellow),
          _span('(night themes only: look right of the phone)\n', color: _dim),
        ], typewriter: true);
        break;

      case 'clear':
        setState(() => _lines.clear());
        break;

      case 'date':
        _out([_span('${DateTime.now()}\n', color: _fg)]);
        break;

      case 'pwd':
        _out([_span('/home/atharva/portfolio\n', color: _fg)]);
        break;

      case 'ls':
        _out([
          _span('about  ', color: _blue),
          _span('skills  ', color: _blue),
          _span('projects  ', color: _blue),
          _span('experience  ', color: _blue),
          _span('achievements  ', color: _blue),
          _span('resume.pdf\n', color: _green),
        ]);
        break;

      case 'exit':
        currentState.changeScreen(const PhoneHomeScreen(), true);
        break;

      default:
        final println = RegExp(
          r'^system\.out\.println\s*\((.*)\)\s*;?\s*$',
          caseSensitive: false,
        ).firstMatch(raw);
        if (println != null) {
          var msg = println.group(1)!.trim();
          if (msg.length >= 2 && msg.startsWith('"') && msg.endsWith('"')) {
            msg = msg.substring(1, msg.length - 1);
          }
          _out([
            _span('$msg\n', color: _fg),
            _span('// verbose? yes. reliable? also yes.\n', color: _dim),
          ]);
        } else if (cmd.startsWith('echo ')) {
          _out([_span('${raw.substring(5)}\n', color: _fg)]);
        } else if (cmd == 'mvn' || cmd.startsWith('mvn ')) {
          _out([
            _span('[INFO] ', color: _blue),
            _span('Scanning for projects...\n', color: _fg),
            _span('[INFO] ', color: _blue),
            _span('Downloading the internet... ☕\n', color: _fg),
            _span('[WARNING] ', color: _yellow),
            _span('47 deps you will never use\n', color: _fg),
            _span('[INFO] ', color: _blue),
            _span('────────────────────\n', color: _dim),
            _span('[INFO] ', color: _blue),
            _span('BUILD SUCCESS\n', color: _green, weight: FontWeight.w700),
            _span('[INFO] ', color: _blue),
            _span('────────────────────\n', color: _dim),
            _span('[INFO] ', color: _blue),
            _span('Total time: one chai break\n', color: _fg),
          ], typewriter: true);
        } else if (cmd.startsWith('public static void main')) {
          _javaHello();
        } else if (cmd.startsWith('java ')) {
          _out([
            _span('did you mean ', color: _dim),
            _span('java -version', color: _yellow),
            _span('? (yes, you did)\n', color: _dim),
          ]);
        } else {
          _out([
            _span('command not found: ', color: _red),
            _span('$cmd\n', color: _fg),
            _span("Type ", color: _dim),
            _span('help', color: _yellow),
            _span(' for available commands.\n', color: _dim),
          ]);
        }
    }
  }

  void _javaHello() {
    _out([
      _span('Compiling ceremony... done.\n', color: _dim),
      _span('Hello, World!\n', color: _green, weight: FontWeight.w700),
      _span('(one class and one method just\n', color: _dim),
      _span(' to print a line. worth it.)\n', color: _dim),
    ], typewriter: true);
  }


  List<TextSpan> _helpRow(String cmd, String desc) {
    return [
      _span('  ${cmd.padRight(14)}', color: _green),
      _span('$desc\n', color: _dim),
    ];
  }

  void _navigateHistory(int direction) {
    if (_history.isEmpty) return;
    _historyIndex = (_historyIndex + direction).clamp(0, _history.length);
    _input.text = _historyIndex < _history.length ? _history[_historyIndex] : '';
    _input.selection = TextSelection.collapsed(offset: _input.text.length);
  }

  @override
  Widget build(BuildContext context) {
    final mono = GoogleFonts.jetBrainsMono(fontSize: 12, height: 1.5);
    return GestureDetector(
      onTap: () => _focus.requestFocus(),
      child: Container(
        color: const Color(0xFF0D1117),
        padding: const EdgeInsets.fromLTRB(12, 8, 12, 8),
        child: Column(
          children: [
            Expanded(
              child: ListView.builder(
                controller: _scroll,
                itemCount: _lines.length,
                itemBuilder: (context, index) {
                  final line = _lines[index];
                  if (line.builder != null) {
                    return line.builder!(mono);
                  }
                  if (line.typewriter && !line.played) {
                    return _TypewriterRichText(
                      spans: line.spans,
                      style: mono,
                      onTick: _scrollToBottom,
                      onComplete: () => line.played = true,
                    );
                  }
                  return SelectableText.rich(
                    TextSpan(style: mono, children: line.spans),
                  );
                },
              ),
            ),
            Row(
              children: [
                Text('atharva@portfolio',
                    style: mono.copyWith(
                        color: _green, fontWeight: FontWeight.w600)),
                Text(':', style: mono.copyWith(color: _fg)),
                Text('~', style: mono.copyWith(color: _blue)),
                Text('\$ ', style: mono.copyWith(color: _fg)),
                Expanded(
                  child: TextField(
                    controller: _input,
                    focusNode: _focus,
                    autofocus: true,
                    cursorColor: _green,
                    cursorWidth: 7,
                    style: mono.copyWith(color: _fg),
                    decoration: const InputDecoration(
                      isDense: true,
                      border: InputBorder.none,
                      contentPadding: EdgeInsets.zero,
                    ),
                    onSubmitted: _submit,
                  ),
                ),
                IconButton(
                  padding: EdgeInsets.zero,
                  constraints: const BoxConstraints(),
                  onPressed: () => _navigateHistory(-1),
                  icon: const Icon(Icons.keyboard_arrow_up,
                      color: _dim, size: 18),
                ),
                IconButton(
                  padding: EdgeInsets.zero,
                  constraints: const BoxConstraints(),
                  onPressed: () => _navigateHistory(1),
                  icon: const Icon(Icons.keyboard_arrow_down,
                      color: _dim, size: 18),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }
}

/// Reveals rich text character by character, like real terminal output.
class _TypewriterRichText extends StatefulWidget {
  const _TypewriterRichText({
    required this.spans,
    required this.style,
    this.onTick,
    this.onComplete,
  });

  final List<TextSpan> spans;
  final TextStyle style;
  final VoidCallback? onTick;
  final VoidCallback? onComplete;

  @override
  State<_TypewriterRichText> createState() => _TypewriterRichTextState();
}

class _TypewriterRichTextState extends State<_TypewriterRichText> {
  Timer? _timer;
  int _visible = 0;
  late final int _total;

  @override
  void initState() {
    super.initState();
    _total = widget.spans.fold(0, (sum, s) => sum + (s.text?.length ?? 0));
    _timer = Timer.periodic(const Duration(milliseconds: 8), (t) {
      if (!mounted) return;
      setState(() => _visible = (_visible + 3).clamp(0, _total));
      widget.onTick?.call();
      if (_visible >= _total) {
        t.cancel();
        widget.onComplete?.call();
      }
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final shown = <TextSpan>[];
    int remaining = _visible;
    for (final span in widget.spans) {
      final text = span.text ?? '';
      if (remaining <= 0) break;
      if (text.length <= remaining) {
        shown.add(span);
        remaining -= text.length;
      } else {
        shown.add(TextSpan(text: text.substring(0, remaining), style: span.style));
        remaining = 0;
      }
    }
    return SelectableText.rich(
      TextSpan(style: widget.style, children: shown),
    );
  }
}

class _Seg {
  const _Seg(this.text, this.color);
  final String text;
  final Color color;
}

/// Neofetch block: a steaming cup of chai/java on the left, system info on
/// the right. Rendered as one unit inside a FittedBox so the two columns
/// scale down together and never wrap apart on narrow screens.
class _NeofetchArt extends StatefulWidget {
  const _NeofetchArt({required this.style});

  final TextStyle style;

  @override
  State<_NeofetchArt> createState() => _NeofetchArtState();
}

class _NeofetchArtState extends State<_NeofetchArt> {
  static const int _artWidth = 19;

  Timer? _timer;
  int _frame = 0;

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(milliseconds: 600), (_) {
      if (!mounted) return;
      setState(() => _frame++);
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  TextSpan _s(String text, Color color, {bool bold = false}) => TextSpan(
        text: text,
        style: TextStyle(
          color: color,
          fontWeight: bold ? FontWeight.w700 : null,
        ),
      );

  @override
  Widget build(BuildContext context) {
    final sway = _frame % 2 == 0;
    final art = <_Seg>[
      _Seg(sway ? '      ( (' : '       ) )', _dim),
      _Seg(sway ? '       ) )' : '      ( (', _dim),
      const _Seg('   ▄▄▄▄▄▄▄▄▄▄', _purple),
      const _Seg('   ██████████─┐', _purple),
      const _Seg('   ██████████ │', _purple),
      const _Seg('   ██████████─┘', _purple),
      const _Seg('    ▀▀▀▀▀▀▀▀', _purple),
    ];
    final uptime = (DateTime.now().year - 2005) - 1;
    final info = <List<TextSpan>>[
      [_s('Atharva Jagtap', _green, bold: true)],
      [_s('─────────────────', _dim)],
      [_s('OS: ', _yellow), _s('AtharvaOS 2.0', _fg)],
      [_s('Role: ', _yellow), _s('Engineer — builds anything', _fg)],
      [_s('Heart: ', _yellow), _s('backend · Java', _fg)],
      [_s('Uptime: ', _yellow), _s('$uptime years', _fg)],
      [_s('Location: ', _yellow), _s('Pune, India', _fg)],
    ];
    final spans = <TextSpan>[];
    for (var i = 0; i < art.length; i++) {
      spans.add(_s(art[i].text.padRight(_artWidth), art[i].color));
      spans.addAll(info[i]);
      spans.add(const TextSpan(text: '\n'));
    }
    return FittedBox(
      fit: BoxFit.scaleDown,
      alignment: Alignment.centerLeft,
      child: Text.rich(TextSpan(style: widget.style, children: spans)),
    );
  }
}
