import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:rive/rive.dart';

class Bird extends StatefulWidget {
  const Bird({super.key, required this.height, required this.width});
  final double height;
  final double width;
  @override
  State<Bird> createState() => _BirdState();
}

class _BirdState extends State<Bird> {
  Artboard? riveArtboard;
  SMIBool? isDance;
  SMITrigger? isLookUp;  // Changed to SMITrigger
  bool isMouseOver = false;

  @override
  void initState() {
    super.initState();
    loadRiveFile();
  }

  void loadRiveFile() async {
    try {
      final bytes = await rootBundle.load("assets/rive/dash_flutter_muscot.riv");
      final file = RiveFile.import(bytes);
      final mainArtBoard = file.mainArtboard;
      // Try both 'bird' and 'birb' depending on your Rive file
      final controller = StateMachineController.fromArtboard(mainArtBoard, 'birb');
      
      if (controller != null) {
        mainArtBoard.addController(controller);
        isDance = controller.findSMI('dance') as SMIBool?;
        isLookUp = controller.findSMI('look up') as SMITrigger?;
        
        // Debug prints to help troubleshoot
        debugPrint("Controller found: ${controller != null}");
        debugPrint("Dance SMI found: ${isDance != null}");
        debugPrint("LookUp SMI found: ${isLookUp != null}");
        
        if (isDance != null) {
          isDance!.value = true;
        }
      }
      
      if (mounted) {
        setState(() => riveArtboard = mainArtBoard);
      }
    } catch (e) {
      debugPrint('Error loading Rive file: $e');
    }
  }

  void handleMouseEnter() {
    if (mounted && isLookUp != null) {
      isLookUp!.fire();  // For SMITrigger, use fire() instead of value
      setState(() => isMouseOver = true);
    }
  }

  void handleMouseExit() {
    if (mounted && isLookUp != null) {
      setState(() => isMouseOver = false);
    }
  }

  void toggleDance() {
    if (mounted && isDance != null) {
      setState(() {
        isDance!.value = !isDance!.value;
        debugPrint("Dance value changed to: ${isDance!.value}");  // Debug print
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    if (riveArtboard == null) {
      return SizedBox(
        height: widget.height,
        width: widget.width,
        child: Center(
          child: CircularProgressIndicator(),  // Better loading indicator
        ),
      );
    }

    return MouseRegion(
      onEnter: (_) => handleMouseEnter(),
      onExit: (_) => handleMouseExit(),
      child: GestureDetector(
        onTapDown: (_) => toggleDance(),  // Changed to onTapDown
        child: SizedBox(
          height: widget.height,
          width: widget.width,
          child: Rive(
            useArtboardSize: true,
            artboard: riveArtboard!,
            fit: BoxFit.contain,  // Changed to contain for better scaling
          ),
        ),
      ),
    );
  }

  @override
  void dispose() {
    // Clean up any controllers or resources
    riveArtboard?.remove();
    super.dispose();
  }
}