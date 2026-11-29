import 'package:device_frame/device_frame.dart';

import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:portfolio/Providers/current_state.dart';
import 'package:portfolio/Screen/phone_home_screen.dart';
import 'package:portfolio/os/status_bar.dart';
import 'package:provider/provider.dart';



class ScreenWrapper extends StatelessWidget {
  final Widget childG;
  const ScreenWrapper({super.key, required this.childG});

  @override
  Widget build(BuildContext context) {
    // Remove the listen: false provider here since we want to listen to all changes
    return Consumer<CurrentState>(
      builder: (context, currentState, _) {
        final lightAppbar =
            !currentState.isMainScreen && currentState.defaultColor == Colors.white;
        // iPad screen is scaled down more than the phones; match status bar.
        final tab = currentState.currentDevice == Devices.ios.iPad;

        final screen = Column(
          key: ValueKey(
              currentState.isMainScreen ? 'home' : currentState.title),
          children: [
            // Appbar section
            if (!currentState.isMainScreen)
              Container(
                width: double.infinity,
                decoration: BoxDecoration(color: currentState.defaultColor),
                padding: EdgeInsets.only(top: tab ? 40 : 30),
                child: Padding(
                  padding: const EdgeInsets.only(left: 18.0, right: 18),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      Text(
                        currentState.title ?? "",
                        style: GoogleFonts.inter(
                            fontSize: tab ? 22 : 18,
                            color: lightAppbar ? Colors.black : Colors.white),
                      ),
                      IconButton(
                        icon: Icon(
                          Icons.close,
                          color: lightAppbar ? Colors.black : Colors.white,
                        ),
                        onPressed: () {
                          currentState.changeScreen(
                            const PhoneHomeScreen(),
                            true,
                          );
                        },
                      ),
                    ],
                  ),
                ),
              ),
            Expanded(
              child: Container(
                child: childG,
              ),
            ),
          ],
        );

        return Stack(
          children: [
            // App screens zoom out of the icon that was tapped (iOS style).
            AnimatedSwitcher(
              duration: const Duration(milliseconds: 380),
              switchInCurve: Curves.easeOutCubic,
              switchOutCurve: Curves.easeInCubic,
              transitionBuilder: (child, animation) {
                return FadeTransition(
                  opacity: animation,
                  child: ScaleTransition(
                    scale: Tween<double>(begin: 0.35, end: 1).animate(animation),
                    alignment: currentState.appOpenAlignment,
                    child: child,
                  ),
                );
              },
              child: screen,
            ),
            Positioned(
              top: 0,
              left: 0,
              right: 0,
              child: PhoneStatusBar(dark: lightAppbar),
            ),
            // Lock the phone again from the home screen.
            if (currentState.isMainScreen)
              Positioned(
                top: tab ? 38 : 30,
                right: tab ? 20 : 12,
                child: IconButton(
                  tooltip: 'Lock',
                  onPressed: currentState.lockPhone,
                  icon: Icon(
                    Icons.lock_outline_rounded,
                    size: tab ? 22 : 18,
                    color: Colors.white.withOpacity(0.85),
                  ),
                ),
              ),
          ],
        );
      },
    );
  }
}
