import 'package:device_frame/device_frame.dart';

import 'package:flutter/material.dart';
import 'package:portfolio/Models/colors_model.dart';
import 'package:portfolio/Screen/phone_home_screen.dart';
import 'package:portfolio/const/data.dart';
import 'package:url_launcher/url_launcher.dart';

enum PhonePhase { booting, locked, unlocked }

/// First impression matches the visitor's clock: sunrise palette in the
/// early morning, blue sky by day, sunset in the evening, night after dark.
ColorModel paletteForLocalHour() {
  final palette = Data.colorPalette;
  final h = DateTime.now().hour;
  if (h >= 5 && h < 8) return palette[0];   // warm sunrise
  if (h >= 8 && h < 16) return palette[3];  // vivid blue day
  if (h >= 16 && h < 19) return palette[5]; // indigo/orange sunset
  if (h >= 19 && h < 23) return palette[4]; // purple evening
  return palette[1];                        // deep night
}

class CurrentState  extends ChangeNotifier{

   DeviceInfo currentDevice=Devices.ios.iPhone13;

   Widget currentScreen =const PhoneHomeScreen();
    bool isMainScreen=true;
    PhonePhase phase = PhonePhase.booting;
    Alignment appOpenAlignment = Alignment.center;
    Color defaultColor=Colors.white;
    String title="adssdssd";
    ColorModel defaultColorModel = paletteForLocalHour();
    
   void appbarColor(Color color){
    defaultColor=color;
    notifyListeners();
   }

   void finishBoot(){
    phase = PhonePhase.locked;
    notifyListeners();
   }

   void unlockPhone(){
    phase = PhonePhase.unlocked;
    notifyListeners();
   }

   void lockPhone(){
    currentScreen = const PhoneHomeScreen();
    isMainScreen = true;
    phase = PhonePhase.locked;
    notifyListeners();
   }

   // Remembers where the tapped app icon is, so the app screen can zoom
   // out of that exact spot (no notify — set right before changeScreen).
   void setAppOpenOrigin(Alignment alignment){
    appOpenAlignment = alignment;
   }


    void changeSelectedDevices(DeviceInfo device){
      currentDevice=device;
       notifyListeners();
    }

    void changeTheme(ColorModel colorModel){
      defaultColorModel=colorModel;
      notifyListeners();
    }

    Future<void> launchInBrowser(String link) async{
         final Uri url=Uri.parse(link); 
      if( await canLaunchUrl(url)){
        await launchUrl(url,);
      }
      else{
         print("something went wrong");
      }
    }
    

   


    void changeScreen(Widget screen, bool isMain){
      currentScreen=screen;
    isMainScreen=isMain;
      notifyListeners();
    }

    Future<void> sendEmail() async {
      const gmail="atharvacjagtap2005@gmail.com";
     final Uri emailUri = Uri.parse('https://mail.google.com/mail/?view=cm&fs=1&to=$gmail');

    if (await canLaunchUrl(emailUri)) {
      await launchUrl(emailUri, mode: LaunchMode.externalApplication);
    } else {
      throw 'Could not launch $emailUri';
    }
    }}