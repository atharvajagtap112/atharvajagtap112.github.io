import 'package:flutter/material.dart';
import 'package:google_fonts/google_fonts.dart';
import 'package:portfolio/animation_widgets.dart/book_animation.dart';
import 'package:portfolio/const/data.dart';


class Education extends StatelessWidget {
  const Education({super.key});

  @override
  Widget build(BuildContext context) {
    // iPad screen is ~2x a phone's width; scale the books with it.
    // The Rive artboard is mostly empty margin (the books drop in from the
    // top), so the box is about twice the screen width and pushed past the
    // bottom-left corner. On a 390pt phone this is the original 800px box
    // at left -290 / bottom -250; the tablet scales up with its width.
    final bookSize = MediaQuery.sizeOf(context).width * 2.05;
    return Scaffold(
      body: Stack(
        fit: StackFit.expand,
        children: [
          // Background gradient
          Container(
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  Color(0xFFF8F9FA),
                  Color(0xFFE9ECEF),
                ],
              ),
            ),
          ),
          
          // Books anchored bottom-left, like the robot mascot on Skills;
          // the list is padded so its last card can scroll clear of it.
          Positioned(
            left: -bookSize * 0.3625,
            bottom: -bookSize * 0.3125,
            child: IgnorePointer(
              child: SizedBox(
                height: bookSize,
                width: bookSize,
                child: const BookAnimation(),
              ),
            ),
          ),
           
          ListView.builder(
            padding: EdgeInsets.fromLTRB(16, 20, 16, bookSize * 0.20),
            itemCount: education.length,
            itemBuilder: (context, index) {
              final experience = education[index];
              return Container(
                margin: const EdgeInsets.only(bottom: 20),
                decoration: BoxDecoration(
                  color: Colors.white.withOpacity(0.9),
                  borderRadius: BorderRadius.circular(20),
                  border: Border.all(
                    color: experience.color.withOpacity(0.2),
                    width: 1,
                  ),
                  boxShadow: [
                    BoxShadow(
                      color: experience.color.withOpacity(0.08),
                      blurRadius: 20,
                      spreadRadius: 2,
                      offset: const Offset(0, 4),
                    ),
                  ],
                ),
                child: Theme(
                  data: Theme.of(context).copyWith(
                    dividerColor: Colors.transparent,
                  ),
                  child: ExpansionTile(
                    tilePadding: const EdgeInsets.all(10),
                    childrenPadding: const EdgeInsets.all(10),
                    leading: Container(
                      width: 4,
                      height: 100,
                      decoration: BoxDecoration(
                        gradient: LinearGradient(
                          begin: Alignment.topCenter,
                          end: Alignment.bottomCenter,
                          colors: [
                            experience.color,
                            experience.color.withOpacity(0.3),
                          ],
                        ),
                        borderRadius: BorderRadius.circular(2),
                        boxShadow: [
                          BoxShadow(
                            color: experience.color.withOpacity(0.3),
                            blurRadius: 8,
                            spreadRadius: 1,
                          ),
                        ],
                      ),
                    ),
                    title: Text(
                      experience.title,
                      style: GoogleFonts.poppins(
                        fontWeight: FontWeight.bold,
                        fontSize: 18,
                        color: const Color(0xFF2D3436),
                      ),
                    ),
                    subtitle: Container(
                      margin: const EdgeInsets.only(top: 10),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            experience.company,
                            style: GoogleFonts.poppins(
                              fontSize: 15,
                              color: experience.color.withOpacity(0.8),
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                          const SizedBox(height: 5),
                          Container(
                            padding: const EdgeInsets.symmetric(horizontal: 5, vertical: 6),
                            decoration: BoxDecoration(
                              color: experience.color.withOpacity(0.08),
                              borderRadius: BorderRadius.circular(30),
                              border: Border.all(
                                color: experience.color.withOpacity(0.2),
                                width: 1,
                              ),
                            ),
                            child: Row(
                              mainAxisSize: MainAxisSize.min,
                              children: [
                                Icon(
                                  Icons.calendar_today,
                                  size: 14,
                                  color: experience.color.withOpacity(0.8),
                                ),
                                const SizedBox(width: 6),
                                Text(
                                  '${experience.startDate} - ${experience.endDate}',
                                  style: GoogleFonts.poppins(
                                    fontSize: 13,
                                    color: experience.color.withOpacity(0.8),
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Icon(
                                  Icons.location_on,
                                  size: 14,
                                  color: experience.color.withOpacity(0.8),
                                ),
                                const SizedBox(width: 2),
                                SizedBox(
                                  width: 42,
                                  child: Text(
                                    experience.location,
                                    style: GoogleFonts.poppins(
                                      fontSize: 13,
                                      color: experience.color.withOpacity(0.8),
                                    ),
                                    overflow: TextOverflow.ellipsis,
                                  ),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                    children: experience.bulletPoints.map((bulletPoint) {
                      return Padding(
                        padding: const EdgeInsets.only(bottom: 15, left: 15),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Container(
                              margin: const EdgeInsets.only(top: 8),
                              width: 6,
                              height: 6,
                              decoration: BoxDecoration(
                                shape: BoxShape.circle,
                                color: experience.color,
                                boxShadow: [
                                  BoxShadow(
                                    color: experience.color.withOpacity(0.3),
                                    blurRadius: 4,
                                    spreadRadius: 1,
                                  ),
                                ],
                              ),
                            ),
                            const SizedBox(width: 15),
                            Expanded(
                              child: Text(
                                bulletPoint,
                                style: GoogleFonts.poppins(
                                  fontSize: 14,
                                  height: 1.5,
                                  letterSpacing: 0.3,
                                  color: const Color(0xFF2D3436).withOpacity(0.9),
                                ),
                              ),
                            ),
                          ],
                        ),
                      );
                    }).toList(),
                  ),
                ),
              );
            }
          ),
        ],
      ),
    );
  }
}