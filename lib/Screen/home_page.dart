import 'package:device_frame/device_frame.dart';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import 'package:portfolio/Providers/current_state.dart';
import 'package:portfolio/Providers/theme_provider.dart';
import 'package:portfolio/os/phone_os.dart';
import 'package:portfolio/const/data.dart';
import 'package:custom_button_builder/custom_button_builder.dart';
import 'package:portfolio/Services/ambient_audio.dart';
import 'package:portfolio/widgets/background/ambient_background.dart';
import 'package:portfolio/widgets/background/sky_life_layer.dart';
import 'package:portfolio/widgets/side_cards.dart';
import 'package:provider/provider.dart';
class HomePage extends StatelessWidget {
  const HomePage({super.key});

  @override
  Widget build(BuildContext context) {
    final size=MediaQuery.of(context).size;
    final devices=Data.deviceModellist;
       ThemeProvider theme = Provider.of<ThemeProvider>(context, listen: false);

    theme.size = MediaQuery.of(context).size;
    theme.widthRatio = theme.size.width / baseWidth;
    theme.heightRatio = theme.size.height / baseHeight;
    CurrentState currentState=Provider.of <CurrentState>( context,listen: false); // these listen: false tells us that whenever there is change in app you dont need to rebuild the entire app
     bool phone = false;
    if (size.width < 800) {
      phone = true;
    }
    return Scaffold(
      body: Stack(
        children: [


        // The Bombay skyline backdrop is built for a wide viewport; on a
        // phone-width screen the towers pack into an unreadable strip, so
        // there we drop it for just the theme gradient.
        Consumer<CurrentState>(
          builder: (context, cs, __) {
            if (phone) {
              return SizedBox.expand(
                child: DecoratedBox(
                  decoration: BoxDecoration(
                    gradient: cs.defaultColorModel.gradient,
                  ),
                ),
              );
            }
            return AmbientBackground(colorModel: cs.defaultColorModel);
          },
        ),

        // Flame-driven boid flocks + festival fireworks, over the painted
        // scene and under the UI. Non-interactive.
        Consumer<CurrentState>(
          builder: (context, _, __) {
            return SkyLifeLayer(
              colorModel: currentState.defaultColorModel,
            );
          },
        ),


          Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const SizedBox(height: 10,),
              Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  phone
                      ? Container()
                      : Column(
                          mainAxisAlignment: MainAxisAlignment.center,
                          children: [
                            Transform(
                              transform: Matrix4.identity()
                                ..setEntry(3, 2, 0.01)
                                ..rotateY(-0.06),
                              alignment: Alignment.bottomCenter,
                              child: Container(
                                margin: EdgeInsets.only(
                                    top: 0, bottom: 10 * theme.heightRatio),
                                child: IntroCard(
                                  height: 395 * theme.heightRatio,
                                  width: 247.5 * theme.widthRatio,
                                ),
                              ),
                            ),
                            Transform(
                              transform: Matrix4.identity()
                                ..setEntry(3, 2, 0.009999)
                                ..rotateY(-0.07),
                              alignment: Alignment.topCenter,
                              child: ConnectCard(
                                height: 175.5 * theme.heightRatio,
                                width: 245 * theme.widthRatio,
                              ),
                            ),
                          ],
                        ).animate().fadeIn(
                            delay: .8.seconds, duration: .7.seconds),


                  //Device--------------------------------------------------------------------------------------------
                  SizedBox(
                    height: size.height-100,
                    child: RepaintBoundary(
                      child: Consumer<CurrentState>(
                        builder: (context, _,__) {
                          return DeviceFrame(
                              device: currentState.currentDevice,
                              isFrameVisible: true,

                              orientation: Orientation.portrait,
                              screen: Container(
                                  decoration: BoxDecoration(
                                  gradient: currentState.defaultColorModel.gradient
                                ),
                                child: const PhoneOS())
                          );
                        }
                      ),
                    ),
                  ),

//-------------------------------------------------------------------------------------------------------------------------------------------------

                     phone
                      ? Container()
                      :
                   Column(
                  children: [
                    //Colors Theme
                    Transform(
                       transform: Matrix4.identity()
                                ..setEntry(3, 2, 0.01)
                                ..rotateY(0.06),
                              alignment: Alignment.bottomCenter,
                      child: Container(
                        margin: EdgeInsets.only(
                            top: 0, bottom: 10 * theme.heightRatio),
                        child: ThemeLabCard(
                          height: 395 * theme.heightRatio,
                          width: 247.5 * theme.widthRatio,
                        ),
                      ),
                    ),
                Transform(
                              transform: Matrix4.identity()
                                ..setEntry(3, 2, 0.00999)
                                ..rotateY(0.06),
                              alignment: Alignment.topCenter,
                              child: QuoteCard(
                                height: 175.5 * theme.heightRatio,
                                width: 245 * theme.widthRatio,
                              ),
                            ),
                  ],
                 ).animate().fadeIn(
                            delay: 1.seconds, duration: .7.seconds)
                ],
              ),

             const SizedBox(height: 10,),


               //Bottom
                Row(

                  mainAxisAlignment: MainAxisAlignment.center,

                  children: [
                     ...List.generate(devices.length, (index) => Consumer<CurrentState>(
                    builder: (context,_,__) {
                       if(phone&&Devices.ios.iPad==devices[index].deviceInfo) return Container();
                      return  CustomButton(
                        margin:  EdgeInsets.symmetric(horizontal: phone? 50 : 150 ),
                        height: 38,
                        width: 38,
                       onPressed: (){
                      currentState.changeSelectedDevices(devices[index].deviceInfo);
                                      },
                                      backgroundColor: Colors.black,
                                      borderRadius: 38,
                      animate: true,
                                      isThreeD: true,
                                      shadowColor: Colors.white,
                                      pressed: (currentState.currentDevice==devices[index].deviceInfo)?  Pressed.pressed : Pressed.notPressed,
                                      child: Icon(devices[index].icon,  color: Colors.white, ) ,

                                      );
                    }
                  )

              ,)],
                )



            ],
          ),

          // Synthesized city ambience (web only): waves + distant hum.
          // Hidden on phone — the ambient scene it pairs with is gone there.
          if (AmbientAudio.supported && !phone)
            const Positioned(right: 14, bottom: 12, child: _SoundToggle()),
        ],
      ),
    );
  }
}

class _SoundToggle extends StatefulWidget {
  const _SoundToggle();

  @override
  State<_SoundToggle> createState() => _SoundToggleState();
}

class _SoundToggleState extends State<_SoundToggle> {
  bool _on = AmbientAudio.enabled;

  @override
  Widget build(BuildContext context) {
    return IconButton(
      tooltip: _on ? 'Mute city ambience' : 'City ambience',
      icon: Icon(
        _on ? Icons.volume_up_rounded : Icons.volume_off_rounded,
        size: 18,
        color: Colors.white54,
      ),
      onPressed: () => setState(() => _on = AmbientAudio.toggle()),
    );
  }
}
