import 'dart:async';
import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/config/app_config.dart';
import '../../core/network/dio_client.dart';
import '../../core/responsive/breakpoints.dart';
import '../../core/widgets/common_widgets.dart';
import '../auth/auth_provider.dart';
import '../models/app_models.dart';
import 'catalog_provider.dart';
import 'widgets/product_card.dart';

class HomeScreen extends ConsumerStatefulWidget {
  const HomeScreen({super.key});

  @override
  ConsumerState<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends ConsumerState<HomeScreen> {
  final _searchCtrl = TextEditingController();
  Timer? _debounce;
  CancelToken? _cancelToken;
  List<Map<String, dynamic>> _suggestions = const [];

  @override
  void dispose() {
    _debounce?.cancel();
    _cancelToken?.cancel();
    _searchCtrl.dispose();
    super.dispose();
  }

  void _onSearchChanged(String value) {
    _debounce?.cancel();
    _cancelToken?.cancel();
    if (value.trim().length < 2) {
      setState(() => _suggestions = const []);
      return;
    }
    _debounce = Timer(AppConfig.searchDebounce, () async {
      final token = CancelToken();
      _cancelToken = token;
      try {
        final data = await fetchSearchSuggestions(
          ref.read(dioProvider),
          value,
          cancelToken: token,
        );
        if (!mounted) return;
        setState(() {
          _suggestions = (data['products'] as List? ?? const [])
              .whereType<Map<String, dynamic>>()
              .toList();
        });
      } catch (_) {}
    });
  }

  @override
  Widget build(BuildContext context) {
    final storeAsync = ref.watch(storeSettingsProvider);
    final categoriesAsync = ref.watch(categoryTreeProvider);
    final curationsAsync = ref.watch(homeCurationsProvider);
    final lang = ref.watch(localeProvider).languageCode;
    final hPad = Responsive.horizontalPadding(context);
    final width = MediaQuery.sizeOf(context).width;
    final cols = Responsive.productGridColumns(width);

    return Scaffold(
      appBar: AppBar(
        title: Row(
          children: [
            Icon(
              Icons.eco_rounded,
              color: Theme.of(context).colorScheme.primary,
            ),
            const SizedBox(width: 8),
            Expanded(
              child: Text(
                storeAsync.value?.storeName ?? 'Kovai Fresh Supermarket',
                overflow: TextOverflow.ellipsis,
                style: const TextStyle(fontWeight: FontWeight.w800),
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: lang == 'ta' ? 'English' : 'தமிழ்',
            onPressed: () => ref
                .read(localeProvider.notifier)
                .setLocale(lang == 'ta' ? 'en' : 'ta'),
            icon: Text(
              lang == 'ta' ? 'EN' : 'தமிழ்',
              style: TextStyle(
                fontWeight: FontWeight.w700,
                color: Theme.of(context).colorScheme.primary,
              ),
            ),
          ),
          IconButton(
            tooltip: 'Notifications',
            onPressed: () => context.push('/notifications'),
            icon: const Icon(Icons.notifications_outlined),
          ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: () async {
          ref.invalidate(storeSettingsProvider);
          ref.invalidate(categoryTreeProvider);
          ref.invalidate(homeCurationsProvider);
        },
        child: CustomScrollView(
          slivers: [
            // Search bar & suggestions
            SliverToBoxAdapter(
              child: Padding(
                padding: EdgeInsets.fromLTRB(hPad, 12, hPad, 8),
                child: Column(
                  children: [
                    TextField(
                      controller: _searchCtrl,
                      onChanged: _onSearchChanged,
                      onSubmitted: (q) {
                        if (q.trim().isNotEmpty) {
                          setState(() => _suggestions = const []);
                          context.push(
                            '/products?search=${Uri.encodeComponent(q.trim())}',
                          );
                        }
                      },
                      decoration: InputDecoration(
                        hintText: lang == 'ta'
                            ? 'பொருட்கள், காய்கறிகள் தேடவும்...'
                            : 'Search fresh vegetables, rice, dairy...',
                        prefixIcon: const Icon(Icons.search_rounded),
                        suffixIcon: _searchCtrl.text.isNotEmpty
                            ? IconButton(
                                icon: const Icon(Icons.clear),
                                onPressed: () {
                                  _searchCtrl.clear();
                                  setState(() => _suggestions = const []);
                                },
                              )
                            : null,
                      ),
                    ),
                    if (_suggestions.isNotEmpty)
                      Card(
                        margin: const EdgeInsets.only(top: 4),
                        child: ListView.separated(
                          shrinkWrap: true,
                          physics: const NeverScrollableScrollPhysics(),
                          itemCount: _suggestions.length,
                          separatorBuilder: (_, _) => const Divider(height: 1),
                          itemBuilder: (_, i) {
                            final item = _suggestions[i];
                            return ListTile(
                              dense: true,
                              leading: AppCachedImage(
                                url: item['thumbnail_url']?.toString(),
                                width: 36,
                                height: 36,
                                borderRadius: BorderRadius.circular(6),
                              ),
                              title: Text(
                                (lang == 'ta' &&
                                        (item['tamil_name'] ?? '')
                                            .toString()
                                            .isNotEmpty)
                                    ? item['tamil_name'].toString()
                                    : (item['name'] ?? '').toString(),
                              ),
                              trailing: Text('₹${item['selling_price']}'),
                              onTap: () {
                                setState(() => _suggestions = const []);
                                context.push('/products/${item['slug']}');
                              },
                            );
                          },
                        ),
                      ),
                  ],
                ),
              ),
            ),

            // Promo Banner
            SliverToBoxAdapter(
              child: Padding(
                padding: EdgeInsets.symmetric(horizontal: hPad, vertical: 6),
                child: Container(
                  padding: const EdgeInsets.all(16),
                  decoration: BoxDecoration(
                    gradient: const LinearGradient(
                      colors: [Color(0xFF047857), Color(0xFF10B981)],
                    ),
                    borderRadius: BorderRadius.circular(16),
                  ),
                  child: Row(
                    children: [
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              storeAsync.value?.isStoreOpen == false
                                  ? 'Currently Closed'
                                  : 'Free Delivery above ₹${storeAsync.value?.freeDeliveryThreshold.toInt() ?? 499}',
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 17,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              storeAsync.value?.tagline.isNotEmpty == true
                                  ? storeAsync.value!.tagline
                                  : 'Farm-fresh groceries delivered to your door',
                              style: TextStyle(
                                color: Colors.white.withValues(alpha: 0.9),
                                fontSize: 13,
                              ),
                            ),
                          ],
                        ),
                      ),
                      const Icon(
                        Icons.local_shipping_rounded,
                        color: Colors.white,
                        size: 40,
                      ),
                    ],
                  ),
                ),
              ),
            ),

            // Categories Horizontal Strip
            categoriesAsync.when(
              loading: () => const SliverToBoxAdapter(
                child: Padding(
                  padding: EdgeInsets.all(24),
                  child: Center(child: CircularProgressIndicator()),
                ),
              ),
              error: (_, _) => const SliverToBoxAdapter(child: SizedBox.shrink()),
              data: (categories) => SliverToBoxAdapter(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Padding(
                      padding: EdgeInsets.fromLTRB(hPad, 16, hPad, 10),
                      child: Text(
                        lang == 'ta' ? 'வகைகள்' : 'Shop by Category',
                        style: Theme.of(context)
                            .textTheme
                            .titleMedium
                            ?.copyWith(fontWeight: FontWeight.w800),
                      ),
                    ),
                    SizedBox(
                      height: 102,
                      child: ListView.separated(
                        scrollDirection: Axis.horizontal,
                        padding: EdgeInsets.symmetric(horizontal: hPad),
                        itemCount: categories.length,
                        separatorBuilder: (_, _) => const SizedBox(width: 12),
                        itemBuilder: (_, i) {
                          final cat = categories[i];
                          return InkWell(
                            borderRadius: BorderRadius.circular(12),
                            onTap: () =>
                                context.push('/products?category=${cat.slug}'),
                            child: SizedBox(
                              width: 78,
                              child: Column(
                                children: [
                                  AppCachedImage(
                                    url: cat.image,
                                    width: 60,
                                    height: 60,
                                    borderRadius: BorderRadius.circular(30),
                                    fallbackIcon: Icons.category_outlined,
                                  ),
                                  const SizedBox(height: 6),
                                  Text(
                                    cat.displayName(lang),
                                    maxLines: 2,
                                    textAlign: TextAlign.center,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                      fontSize: 11,
                                      fontWeight: FontWeight.w600,
                                      height: 1.15,
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          );
                        },
                      ),
                    ),
                  ],
                ),
              ),
            ),

            // Curations
            ...curationsAsync.when(
              loading: () => [
                const SliverToBoxAdapter(
                  child: Padding(
                    padding: EdgeInsets.all(40),
                    child: Center(child: CircularProgressIndicator()),
                  ),
                ),
              ],
              error: (err, _) => [
                SliverToBoxAdapter(
                  child: ErrorStateView(
                    message: err.toString(),
                    onRetry: () => ref.invalidate(homeCurationsProvider),
                  ),
                ),
              ],
              data: (curations) {
                final sections = <MapEntry<String, String>>[
                  MapEntry('flash_deals', lang == 'ta' ? '⚡ மின்னல் சலுகைகள்' : '⚡ Flash Deals'),
                  MapEntry('today_deals', lang == 'ta' ? 'இன்றைய சலுகைகள்' : "Today's Deals"),
                  MapEntry('best_sellers', lang == 'ta' ? 'அதிகம் விற்பனையானவை' : 'Best Sellers'),
                  MapEntry('featured', lang == 'ta' ? 'சிறப்புப் பொருட்கள்' : 'Featured Picks'),
                  MapEntry('new_arrivals', lang == 'ta' ? 'புதிய வரவுகள்' : 'New Arrivals'),
                ];
                final slivers = <Widget>[];
                for (final sec in sections) {
                  final items = curations[sec.key] ?? const <ProductModel>[];
                  if (items.isEmpty) continue;
                  slivers.add(
                    SliverToBoxAdapter(
                      child: Padding(
                        padding: EdgeInsets.fromLTRB(hPad, 20, hPad, 10),
                        child: Row(
                          children: [
                            Expanded(
                              child: Text(
                                sec.value,
                                style: Theme.of(context)
                                    .textTheme
                                    .titleMedium
                                    ?.copyWith(fontWeight: FontWeight.w800),
                              ),
                            ),
                            TextButton(
                              onPressed: () => context.push('/products'),
                              child: const Text('View all'),
                            ),
                          ],
                        ),
                      ),
                    ),
                  );
                  slivers.add(
                    SliverPadding(
                      padding: EdgeInsets.symmetric(horizontal: hPad),
                      sliver: SliverGrid(
                        gridDelegate: SliverGridDelegateWithFixedCrossAxisCount(
                          crossAxisCount: cols,
                          childAspectRatio: 0.68,
                          crossAxisSpacing: 10,
                          mainAxisSpacing: 10,
                        ),
                        delegate: SliverChildBuilderDelegate(
                          (_, i) => ProductCard(product: items[i]),
                          childCount: items.length,
                        ),
                      ),
                    ),
                  );
                }
                return slivers;
              },
            ),
            const SliverToBoxAdapter(child: SizedBox(height: 28)),
          ],
        ),
      ),
    );
  }
}
