import 'dart:async';

import 'package:device_frame/device_frame.dart';
import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:portfolio/Providers/current_state.dart';
import 'package:provider/provider.dart';

/// Slim iOS-style status bar rendered inside the virtual phone screen.
class PhoneStatusBar extends StatefulWidget {
  const PhoneStatusBar({super.key, this.dark = false});

  /// Use dark glyphs (for light app bars).
  final bool dark;

  @override
  State<PhoneStatusBar> createState() => _PhoneStatusBarState();
}

class _PhoneStatusBarState extends State<PhoneStatusBar> {
  Timer? _timer;
  DateTime _now = DateTime.now();

  @override
  void initState() {
    super.initState();
    _timer = Timer.periodic(const Duration(seconds: 15), (_) {
      if (mounted) setState(() => _now = DateTime.now());
    });
  }

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  String get _time {
    final h = _now.hour % 12 == 0 ? 12 : _now.hour % 12;
    final m = _now.minute.toString().padLeft(2, '0');
    return '$h:$m';
  }

  @override
  Widget build(BuildContext context) {
    final color = widget.dark ? Colors.black87 : Colors.white;
    final device =
        Provider.of<CurrentState>(context).currentDevice;
    // The OnePlus 8 Pro frame has a punch-hole camera at the top-left, so the
    // clock needs to clear it; iPhone's notch is centered and iPad has none.
    final leftInset = device == Devices.android.onePlus8Pro ? 56.0 : 28.0;
    // iPad screen is scaled down ~25% more than the phones, so bump sizes.
    final tab = device == Devices.ios.iPad;
    final glyph = tab ? 18.0 : 14.0;
    return Padding(
      padding: tab
          ? const EdgeInsets.only(left: 36, right: 32, top: 12)
          : EdgeInsets.only(left: leftInset, right: 24, top: 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          Text(
            _time,
            style: GoogleFonts.exo(
              fontSize: tab ? 16 : 13,
              fontWeight: FontWeight.w700,
              color: color,
            ),
          ),
          Row(
            children: [
              Icon(Icons.signal_cellular_alt_rounded, size: glyph, color: color),
              const SizedBox(width: 4),
              Icon(Icons.wifi_rounded, size: glyph, color: color),
              const SizedBox(width: 4),
              Icon(Icons.battery_5_bar_rounded, size: glyph + 1, color: color),
            ],
          ),
        ],
      ),
    );
  }
}
