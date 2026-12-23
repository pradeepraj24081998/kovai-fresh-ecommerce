import 'package:flutter/material.dart';
import '../responsive/breakpoints.dart';

class AdaptiveNavItem {
  const AdaptiveNavItem({
    required this.label,
    required this.icon,
    required this.selectedIcon,
    this.badgeCount = 0,
  });

  final String label;
  final IconData icon;
  final IconData selectedIcon;
  final int badgeCount;
}

/// Switches automatically between Bottom NavigationBar (phones),
/// NavigationRail (foldables/tablets), and extended rail/sidebar (desktop).
class AdaptiveNavigationScaffold extends StatelessWidget {
  const AdaptiveNavigationScaffold({
    super.key,
    required this.selectedIndex,
    required this.onDestinationSelected,
    required this.items,
    required this.body,
  });

  final int selectedIndex;
  final ValueChanged<int> onDestinationSelected;
  final List<AdaptiveNavItem> items;
  final Widget body;

  Widget _badged(IconData icon, int count) {
    if (count <= 0) return Icon(icon);
    return Badge(
      label: Text(count > 99 ? '99+' : '$count'),
      child: Icon(icon),
    );
  }

  @override
  Widget build(BuildContext context) {
    final sizeClass = Responsive.of(context);
    final useRail = sizeClass != DeviceSizeClass.small &&
        sizeClass != DeviceSizeClass.compact;
    final extended = sizeClass == DeviceSizeClass.expanded ||
        sizeClass == DeviceSizeClass.large;

    if (!useRail) {
      return Scaffold(
        body: body,
        bottomNavigationBar: NavigationBar(
          selectedIndex: selectedIndex,
          onDestinationSelected: onDestinationSelected,
          destinations: [
            for (final item in items)
              NavigationDestination(
                icon: _badged(item.icon, item.badgeCount),
                selectedIcon: _badged(item.selectedIcon, item.badgeCount),
                label: item.label,
              ),
          ],
        ),
      );
    }

    return Scaffold(
      body: Row(
        children: [
          NavigationRail(
            extended: extended,
            selectedIndex: selectedIndex,
            onDestinationSelected: onDestinationSelected,
            labelType:
                extended ? NavigationRailLabelType.none : NavigationRailLabelType.all,
            leading: Padding(
              padding: const EdgeInsets.symmetric(vertical: 12),
              child: Icon(
                Icons.eco_rounded,
                size: 32,
                color: Theme.of(context).colorScheme.primary,
              ),
            ),
            destinations: [
              for (final item in items)
                NavigationRailDestination(
                  icon: _badged(item.icon, item.badgeCount),
                  selectedIcon: _badged(item.selectedIcon, item.badgeCount),
                  label: Text(item.label),
                ),
            ],
          ),
          const VerticalDivider(width: 1),
          Expanded(
            child: Center(
              child: ConstrainedBox(
                constraints: BoxConstraints(maxWidth: Responsive.maxContentWidth),
                child: body,
              ),
            ),
          ),
        ],
      ),
    );
  }
}
