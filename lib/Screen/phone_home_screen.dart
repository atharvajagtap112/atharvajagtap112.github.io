import 'package:device_frame/device_frame.dart';
import 'package:flutter/material.dart';
import 'package:flutter_svg/svg.dart';

import 'package:google_fonts/google_fonts.dart';

import 'package:custom_button_builder/custom_button_builder.dart';
import 'package:portfolio/Providers/current_state.dart';
import 'package:portfolio/const/data.dart';
import 'package:provider/provider.dart';
import 'package:url_launcher/url_launcher.dart';

class PhoneHomeScreen extends StatelessWidget {
  const PhoneHomeScreen({super.key});

  @override
  Widget build(BuildContext context) {
    CurrentState currentState=Provider.of <CurrentState>( context,listen: true); // these listen: false tells us that whenever there is change in app you dont need to rebuild the entire app
   
    return Container(
                              padding: const EdgeInsets.only(
                                top: 70, left: 5, right: 5
                              ),
                            
                               
                                child:Wrap( 
                                
                                  crossAxisAlignment: WrapCrossAlignment.center,
                                  alignment: WrapAlignment.start,
                                  children: [ 
                                    ...List.generate(apps.length, (index) => 
                                     Container(
                                      margin: EdgeInsets.only( 
                                          right: currentState.currentDevice==Devices.ios.iPhone13?14:10,
                                          left:currentState.currentDevice==Devices.ios.iPhone13?14:10, 
                                          top: 10,
                                          bottom: 20
                                
                                      ),
                                       child: 
                                       Column(
                                        crossAxisAlignment: CrossAxisAlignment.center,
                                        children: [
                                        Consumer<CurrentState>(
                                          builder: (context,_,__ ) {
                                            return CustomButton(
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
                                            borderRadius: currentState.currentDevice==Devices.ios.iPhone13? 8: 100,
                                            backgroundColor: Colors.white,
                                            margin: const EdgeInsets.only(bottom: 5),
                                            width: currentState.currentDevice==Devices.ios.iPad?80:55,
                                            height: currentState.currentDevice==Devices.ios.iPad?80:55,
                                            child: Center(
                                              child: apps[index].assetPath!=null? 
                                              SvgPicture.asset(apps[index].assetPath!,
                                               height: currentState.currentDevice==Devices.ios.iPad?55:32, 
                                               width: currentState.currentDevice==Devices.ios.iPad?55:32 )  :  Icon(apps[index].icon,
                                              size: 35, 
                                              color: Colors.black,
                                              )
                                              
                                              ),
                                            );
                                          }
                                        ),
                                
                                         SizedBox(width: 65, 
                                         child:Center(
                                           child: Text(apps[index].title ,
                                            style: GoogleFonts.openSans(
                                            fontSize: 12,
                                            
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