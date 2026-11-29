/// A skill, sized by how much it actually gets used.
///
/// [tier] drives how large the name is set: 1 is what gets built in daily,
/// 2 is hands-on, 3 is shipped with but not a specialism. [group] is what it
/// clusters with when one is tapped. There is deliberately no per-skill colour
/// — colour belongs to the group, and only while that group is selected.
class SkillsModel {
  final String skillName;
  final int tier;
  final String group;

  const SkillsModel({
    required this.skillName,
    this.tier = 3,
    this.group = '',
  });
}
