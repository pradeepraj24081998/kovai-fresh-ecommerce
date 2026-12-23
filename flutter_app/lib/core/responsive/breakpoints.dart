import 'package:flutter/widgets.dart';

enum DeviceSizeClass { small, compact, medium, expanded, large }

/// Material 3 adaptive breakpoints supporting phones, foldables, tablets, and desktop/web.
class Responsive {
  static DeviceSizeClass of(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    return fromWidth(width);
  }

  static DeviceSizeClass fromWidth(double width) {
    if (width < 360) return DeviceSizeClass.small;
    if (width < 600) return DeviceSizeClass.compact;
    if (width < 840) return DeviceSizeClass.medium;
    if (width < 1200) return DeviceSizeClass.expanded;
    return DeviceSizeClass.large;
  }

  static bool isCompactOrSmaller(BuildContext context) {
    final cls = of(context);
    return cls == DeviceSizeClass.small || cls == DeviceSizeClass.compact;
  }

  static bool isWide(BuildContext context) {
    final cls = of(context);
    return cls == DeviceSizeClass.expanded || cls == DeviceSizeClass.large;
  }

  static int productGridColumns(double width) {
    if (width < 600) return 2;
    if (width < 840) return 3;
    if (width < 1200) return 4;
    return 5;
  }

  static double maxContentWidth = 1400;

  static double horizontalPadding(BuildContext context) {
    switch (of(context)) {
      case DeviceSizeClass.small:
        return 12;
      case DeviceSizeClass.compact:
        return 16;
      case DeviceSizeClass.medium:
        return 20;
      case DeviceSizeClass.expanded:
      case DeviceSizeClass.large:
        return 24;
    }
  }
}
