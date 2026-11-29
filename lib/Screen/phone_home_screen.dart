import 'package:device_frame/device_frame.dart';
import 'package:flutter/material.dart';
import 'package:flutter_svg/svg.dart';

import 'package:google_fonts/google_fonts.dart';

import 'package:custom_button_builder/custom_button_builder.dart';
import 'package:portfolio/Providers/current_state.dart';
import 'package:portfolio/const/data.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';

class PhoneHomeScreen extends StatefulWidget {
  const PhoneHomeScreen({super.key});

  @override
  State<PhoneHomeScreen> createState() => _PhoneHomeScreenState();
}

class _PhoneHomeScreenState extends State<PhoneHomeScreen> {
  final GlobalKey _homeKey = GlobalKey();

  // Remember where the icon was tapped so the app can zoom out of that spot.
  void _recordTapOrigin(PointerDownEvent event, CurrentState currentState) {
    final box = _homeKey.currentContext?.findRenderObject() as RenderBox?;
    if (box == null || !box.hasSize) return;
    final local = box.globalToLocal(event.position);
    currentState.setAppOpenOrigin(Alignment(
      (local.dx / box.size.width) * 2 - 1,
      (local.dy / box.size.height) * 2 - 1,
    ));
  }

  @override
  Widget build(BuildContext context) {
    CurrentState currentState=Provider.of <CurrentState>( context,listen: true); // these listen: false tells us that whenever there is change in app you dont need to rebuild the entire app
    // iPad screen is 810pt wide (vs ~390 on phones) and gets scaled down more
    // to fit the window, so it uses a 6-column grid with larger icons/text:
    // 6 cells x (110 label + 2x5 margin) = 720, fits 810 - 2x44 padding.
    final tab = currentState.currentDevice == Devices.ios.iPad;

    return Container(
                              key: _homeKey,
                              padding: tab
                                ? const EdgeInsets.only(top: 96, left: 44, right: 44)
                                : const EdgeInsets.only(
                                top: 70, left: 5, right: 5
                              ),


                                child:Wrap(

                                  crossAxisAlignment: WrapCrossAlignment.center,
                                  alignment: WrapAlignment.start,
                                  children: [
                                    ...List.generate(apps.length, (index) =>
                                     Container(
                                      margin: EdgeInsets.only(
                                          right: tab ? 5 : currentState.currentDevice==Devices.ios.iPhone13?14:10,
                                          left: tab ? 5 : currentState.currentDevice==Devices.ios.iPhone13?14:10,
                                          top: 10,
                                          bottom: tab ? 28 : 20

                                      ),
                                       child:
                                       Column(
                                        crossAxisAlignment: CrossAxisAlignment.center,
                                        children: [
                                        Consumer<CurrentState>(
                                          builder: (context,_,__ ) {
                                            return Listener(
                                              onPointerDown: (event) =>
                                                  _recordTapOrigin(event, currentState),
                                              child: CustomButton(
                                                onPressed: (){
                                                  if(apps[index].link!=null) {
                                                    apps[index].title=="Gmail"? sendEmail():
                                                    //currentState.launchInBrowser(apps[index].link!);
                                                    _launchUrl(apps[index].link!);
                                                  }else{
                                                    currentState.title=apps[index].title;
                                                    currentState.appbarColor(apps[index].color);
                                                    currentState.changeScreen(apps[index].screen!, false);
                                                  }
                                                },
                                              borderRadius: tab ? 20 : currentState.currentDevice==Devices.ios.iPhone13? 8: 100,
                                              backgroundColor: Colors.white,
                                              margin: const EdgeInsets.only(bottom: 5),
                                              width: tab ? 84 : 55,
                                              height: tab ? 84 : 55,
                                              child: Center(
                                                child: apps[index].assetPath!=null?
                                                SvgPicture.asset(apps[index].assetPath!,
                                                 height: tab ? 56 : 32,
                                                 width: tab ? 56 : 32 )  :  Icon(apps[index].icon,
                                                size: tab ? 50 : 35,
                                                color: Colors.black,
                                                )

                                                ),
                                              ),
                                            );
                                          }
                                        ),

                                         SizedBox(width: tab ? 110 : 65,
                                         child:Center(
                                           child: Text(apps[index].title ,
                                            style: GoogleFonts.openSans(
                                            fontSize: tab ? 15 : 12,

                                            color: Colors.white,
                                            fontWeight: FontWeight.bold
                                            ),
                                            overflow: TextOverflow.ellipsis,
                                            maxLines: 1,
                                             ),
                                         ) ,)

                                       ],),
                                     )
                                    )
                                  ],
                                ),
                            );
  }
}


Future<void> _launchUrl(String url) async {

final Uri url0 = Uri.parse(url);
  if (!await launchUrl(url0)) {
    throw Exception('Could not launch $url0');
  }
}

Future<void> sendEmail() async {
      const gmail="atharvacjagtap2005@gmail.com";
   final Uri emailUri = Uri(
    scheme: 'mailto',
    path: gmail,

  );
  final Uri url= Uri.parse( 'https://mail.google.com/mail/?view=cm&fs=1&to=$gmail');
    if (!await launchUrl(url)) {
      throw 'Could not launch $url';
    }
    }