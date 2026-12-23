import 'package:flutter_test/flutter_test.dart';
import 'package:kovai_fresh/core/config/app_config.dart';
import 'package:kovai_fresh/core/enums/domain_enums.dart';
import 'package:kovai_fresh/core/responsive/breakpoints.dart';
import 'package:kovai_fresh/core/utils/formatters.dart';

void main() {
  test('AppConfig.resolveMediaUrl normalizes relative media paths', () {
    final abs = 'https://cdn.example.com/item.jpg';
    expect(AppConfig.resolveMediaUrl(abs), abs);
    expect(
      AppConfig.resolveMediaUrl('/media/products/rice.jpg'),
      '${AppConfig.origin}/media/products/rice.jpg',
    );
    expect(AppConfig.resolveMediaUrl(''), '');
  });

  test('Responsive breakpoints map all device sizes accurately', () {
    expect(Responsive.fromWidth(320), DeviceSizeClass.small);
    expect(Responsive.fromWidth(390), DeviceSizeClass.compact);
    expect(Responsive.fromWidth(700), DeviceSizeClass.medium);
    expect(Responsive.fromWidth(1024), DeviceSizeClass.expanded);
    expect(Responsive.fromWidth(1440), DeviceSizeClass.large);
    expect(Responsive.productGridColumns(390), 2);
    expect(Responsive.productGridColumns(700), 3);
    expect(Responsive.productGridColumns(1024), 4);
    expect(Responsive.productGridColumns(1400), 5);
  });

  test('Safe parsers handle DRF decimal strings', () {
    expect(parseDouble('499.50'), 499.50);
    expect(parseDouble(null, 10), 10.0);
    expect(parseInt('5'), 5);
    expect(parseBool('true'), true);
    expect(OrderStatuses.canCancel(OrderStatuses.placed), true);
    expect(OrderStatuses.canCancel(OrderStatuses.outForDelivery), false);
    expect(OrderStatuses.canCancel(OrderStatuses.delivered), false);
  });
}
