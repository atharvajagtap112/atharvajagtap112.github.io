import 'package:flutter/material.dart';
import 'package:rive/rive.dart';

class BackroundAnimation extends StatelessWidget {
  const BackroundAnimation({super.key});

  @override
  Widget build(BuildContext context) {
    return RiveAnimation.asset(
                      'assets/rive/new_file.riv',
                      fit: BoxFit.cover,
                    );
  }
}