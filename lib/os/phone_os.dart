import 'package:flutter/material.dart';
import 'package:portfolio/Providers/current_state.dart';
import 'package:portfolio/Screen/phone_screen_wrapper.dart';
import 'package:portfolio/os/boot_screen.dart';
import 'package:portfolio/os/lock_screen.dart';
import 'package:provider/provider.dart';

/// Root of the virtual phone: boots, then locks, then shows the home screen.
class PhoneOS extends StatelessWidget {
  const PhoneOS({super.key});

  @override
  Widget build(BuildContext context) {
    return Consumer<CurrentState>(
      builder: (context, currentState, _) {
        Widget child;
        switch (currentState.phase) {
          case PhonePhase.booting:
            child = const BootScreen(key: ValueKey('boot'));
            break;
          case PhonePhase.locked:
            child = const LockScreen(key: ValueKey('lock'));
            break;
          case PhonePhase.unlocked:
            child = ScreenWrapper(
              key: const ValueKey('os'),
              childG: currentState.currentScreen,
            );
            break;
        }
        return AnimatedSwitcher(
          duration: const Duration(milliseconds: 500),
          switchInCurve: Curves.easeOutCubic,
          switchOutCurve: Curves.easeInCubic,
          transitionBuilder: (widget, animation) {
            // lock screen slides up and fades away; next screen fades in
            final isLock = widget.key == const ValueKey('lock');
            if (isLock) {
              return SlideTransition(
                position: Tween<Offset>(
                  begin: const Offset(0, -1),
                  end: Offset.zero,
                ).animate(animation),
                child: widget,
              );
            }
            return FadeTransition(
              opacity: animation,
              child: ScaleTransition(
                scale: Tween<double>(begin: 1.08, end: 1).animate(animation),
                child: widget,
              ),
            );
          },
          child: child,
        );
      },
    );
  }
}
