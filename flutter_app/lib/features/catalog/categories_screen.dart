import 'package:dio/dio.dart';
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/network/api_endpoints.dart';
import '../../core/network/api_exception.dart';
import '../../core/network/dio_client.dart';
import '../../core/responsive/breakpoints.dart';
import '../../core/utils/formatters.dart';
import '../../core/widgets/common_widgets.dart';
import '../auth/auth_provider.dart';
import '../models/app_models.dart';
import 'catalog_provider.dart';
import 'widgets/product_card.dart';

class CategoriesScreen extends ConsumerWidget {
  const CategoriesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final catsAsync = ref.watch(categoryTreeProvider);
    final lang = ref.watch(localeProvider).languageCode;
    final hPad = Responsive.horizontalPadding(context);

    return Scaffold(
      appBar: AppBar(title: Text(lang == 'ta' ? 'வகைகள்' : 'Categories')),
      body: catsAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorStateView(
          message: e.toString(),
          onRetry: () => ref.invalidate(categoryTreeProvider),
        ),
        data: (categories) => ListView.separated(
          padding: EdgeInsets.all(hPad),
          itemCount: categories.length,
          separatorBuilder: (_, _) => const SizedBox(height: 10),
          itemBuilder: (_, i) {
            final cat = categories[i];
            return Card(
              child: ExpansionTile(
                leading: AppCachedImage(
                  url: cat.image,
                  width: 44,
                  height: 44,
                  borderRadius: BorderRadius.circular(10),
                  fallbackIcon: Icons.category_outlined,
                ),
                title: Text(
                  cat.displayName(lang),
                  style: const TextStyle(fontWeight: FontWeight.w700),
                ),
                subtitle: cat.tamilName.isNotEmpty && lang != 'ta'
                    ? Text(cat.tamilName)
                    : null,
                trailing: cat.children.isEmpty
                    ? IconButton(
                        icon: const Icon(Icons.chevron_right),
                        onPressed: () =>
                            context.push('/products?category=${cat.slug}'),
                      )
                    : null,
                children: [
                  ListTile(
                    title: Text('View all ${cat.name}'),
                    trailing: const Icon(Icons.arrow_forward, size: 18),
                    onTap: () =>
                        context.push('/products?category=${cat.slug}'),
                  ),
                  for (final child in cat.children)
                    ListTile(
                      contentPadding: const EdgeInsets.only(left: 36, right: 16),
                      title: Text(child.displayName(lang)),
                      trailing: const Icon(Icons.chevron_right, size: 18),
                      onTap: () =>
                          context.push('/products?category=${child.slug}'),
                    ),
                ],
              ),
            );
          },
        ),
      ),
    );
  }
}

class ProductListingScreen extends ConsumerStatefulWidget {
  const ProductListingScreen({
    super.key,
    this.categorySlug,
    this.initialSearch,
  });

  final String? categorySlug;
  final String? initialSearch;

  @override
  ConsumerState<ProductListingScreen> createState() =>
      _ProductListingScreenState();
}

class _ProductListingScreenState extends ConsumerState<ProductListingScreen> {
  String _ordering = '-created_at';
  bool _inStockOnly = false;
  late final TextEditingController _searchCtrl;
  late final ScrollController _scrollCtrl;
  String _search = '';

  List<ProductModel> _products = [];
  int _totalCount = 0;
  int _page = 1;
  bool _hasMore = false;
  bool _isLoading = true;
  bool _isLoadingMore = false;
  String? _error;

  @override
  void initState() {
    super.initState();
    _search = widget.initialSearch ?? '';
    _searchCtrl = TextEditingController(text: _search);
    _scrollCtrl = ScrollController()..addListener(_onScroll);
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted) _loadPage(reset: true);
    });
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    _scrollCtrl.dispose();
    super.dispose();
  }

  void _onScroll() {
    if (!_hasMore || _isLoadingMore || _isLoading) return;
    if (_scrollCtrl.position.pixels >=
        _scrollCtrl.position.maxScrollExtent - 400) {
      _loadPage(reset: false);
    }
  }

  Future<void> _loadPage({required bool reset}) async {
    if (!mounted) return;
    if (reset) {
      setState(() {
        _isLoading = true;
        _error = null;
        _page = 1;
      });
    } else {
      if (_isLoadingMore || !_hasMore) return;
      setState(() => _isLoadingMore = true);
    }

    final targetPage = reset ? 1 : _page + 1;
    final params = <String, dynamic>{
      'ordering': _ordering,
      'page': targetPage,
    };
    if (widget.categorySlug != null && widget.categorySlug!.isNotEmpty) {
      params['category__slug'] = widget.categorySlug;
    }
    if (_search.trim().isNotEmpty) {
      params['search'] = _search.trim();
    }
    if (_inStockOnly) {
      params['in_stock'] = 'true';
    }

    try {
      final res = await ref.read(dioProvider).get(
            ApiEndpoints.products,
            queryParameters: params,
          );
      final data = res.data;
      final List rawList;
      final int count;
      final bool hasNext;

      if (data is Map<String, dynamic>) {
        rawList = data['results'] as List? ?? const [];
        count = parseInt(data['count'], rawList.length);
        final next = data['next']?.toString() ?? '';
        hasNext = next.isNotEmpty;
      } else if (data is List) {
        rawList = data;
        count = data.length;
        hasNext = false;
      } else {
        rawList = const [];
        count = 0;
        hasNext = false;
      }

      final items = rawList
          .whereType<Map<String, dynamic>>()
          .map(ProductModel.fromJson)
          .toList();

      if (!mounted) return;
      setState(() {
        _products = reset ? items : [..._products, ...items];
        _totalCount = count > _products.length ? count : _products.length;
        _page = targetPage;
        _hasMore = hasNext;
        _error = null;
        _isLoading = false;
        _isLoadingMore = false;
      });
    } on DioException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = ApiException.fromDio(e).message;
        _isLoading = false;
        _isLoadingMore = false;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _error = 'Failed to load products: $e';
        _isLoading = false;
        _isLoadingMore = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    final hPad = Responsive.horizontalPadding(context);
    final cols = Responsive.productGridColumns(MediaQuery.sizeOf(context).width);
    final titleBase = widget.categorySlug != null
        ? widget.categorySlug!.replaceAll('-', ' ').toUpperCase()
        : 'All Products';

    return Scaffold(
      appBar: AppBar(
        title: Text(
          _totalCount > 0
              ? '$titleBase (${_products.length}/$_totalCount)'
              : titleBase,
          overflow: TextOverflow.ellipsis,
        ),
      ),
      body: Column(
        children: [
          Padding(
            padding: EdgeInsets.fromLTRB(hPad, 8, hPad, 8),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _searchCtrl,
                    decoration: const InputDecoration(
                      hintText: 'Search products...',
                      prefixIcon: Icon(Icons.search),
                    ),
                    onSubmitted: (v) {
                      _search = v.trim();
                      _loadPage(reset: true);
                    },
                  ),
                ),
                const SizedBox(width: 8),
                PopupMenuButton<String>(
                  icon: const Icon(Icons.sort_rounded),
                  onSelected: (v) {
                    _ordering = v;
                    _loadPage(reset: true);
                  },
                  itemBuilder: (_) => const [
                    PopupMenuItem(value: '-created_at', child: Text('Newest')),
                    PopupMenuItem(
                        value: 'selling_price',
                        child: Text('Price: Low to High')),
                    PopupMenuItem(
                        value: '-selling_price',
                        child: Text('Price: High to Low')),
                    PopupMenuItem(value: '-rating', child: Text('Top Rated')),
                    PopupMenuItem(
                        value: '-discount_percentage',
                        child: Text('Biggest Discount')),
                  ],
                ),
              ],
            ),
          ),
          Padding(
            padding: EdgeInsets.symmetric(horizontal: hPad),
            child: Align(
              alignment: Alignment.centerLeft,
              child: FilterChip(
                label: const Text('In Stock Only'),
                selected: _inStockOnly,
                onSelected: (v) {
                  _inStockOnly = v;
                  _loadPage(reset: true);
                },
              ),
            ),
          ),
          const SizedBox(height: 8),
          Expanded(
            child: _isLoading
                ? const Center(child: CircularProgressIndicator())
                : _error != null && _products.isEmpty
                    ? ErrorStateView(
                        message: _error!,
                        onRetry: () => _loadPage(reset: true),
                      )
                    : _products.isEmpty
                        ? const EmptyStateView(
                            icon: Icons.search_off_rounded,
                            title: 'No products found',
                            subtitle: 'Try adjusting your search or filter.',
                          )
                        : RefreshIndicator(
                            onRefresh: () => _loadPage(reset: true),
                            child: NotificationListener<ScrollNotification>(
                              onNotification: (notification) {
                                if (notification.metrics.pixels >=
                                        notification.metrics.maxScrollExtent -
                                            300 &&
                                    _hasMore &&
                                    !_isLoadingMore &&
                                    !_isLoading) {
                                  _loadPage(reset: false);
                                }
                                return false;
                              },
                              child: CustomScrollView(
                                controller: _scrollCtrl,
                                physics:
                                    const AlwaysScrollableScrollPhysics(),
                                slivers: [
                                  SliverToBoxAdapter(
                                    child: Padding(
                                      padding: EdgeInsets.fromLTRB(
                                        hPad,
                                        4,
                                        hPad,
                                        0,
                                      ),
                                      child: Text(
                                        'Showing ${_products.length} of $_totalCount products',
                                        style: Theme.of(context)
                                            .textTheme
                                            .bodySmall,
                                      ),
                                    ),
                                  ),
                                  SliverPadding(
                                    padding: EdgeInsets.all(hPad),
                                    sliver: SliverGrid(
                                      gridDelegate:
                                          SliverGridDelegateWithFixedCrossAxisCount(
                                        crossAxisCount: cols,
                                        childAspectRatio: 0.68,
                                        crossAxisSpacing: 10,
                                        mainAxisSpacing: 10,
                                      ),
                                      delegate: SliverChildBuilderDelegate(
                                        (_, i) =>
                                            ProductCard(product: _products[i]),
                                        childCount: _products.length,
                                      ),
                                    ),
                                  ),
                                  SliverToBoxAdapter(
                                    child: Padding(
                                      padding: const EdgeInsets.fromLTRB(
                                        16,
                                        8,
                                        16,
                                        28,
                                      ),
                                      child: Center(
                                        child: _isLoadingMore
                                            ? const Row(
                                                mainAxisSize: MainAxisSize.min,
                                                children: [
                                                  SizedBox(
                                                    width: 18,
                                                    height: 18,
                                                    child:
                                                        CircularProgressIndicator(
                                                      strokeWidth: 2,
                                                    ),
                                                  ),
                                                  SizedBox(width: 10),
                                                  Text('Loading more...'),
                                                ],
                                              )
                                            : _hasMore
                                                ? OutlinedButton(
                                                    onPressed: () =>
                                                        _loadPage(reset: false),
                                                    child: Text(
                                                      'Load More (${_totalCount - _products.length} left)',
                                                    ),
                                                  )
                                                : Text(
                                                    'All $_totalCount products loaded',
                                                    style: Theme.of(context)
                                                        .textTheme
                                                        .bodySmall,
                                                  ),
                                      ),
                                    ),
                                  ),
                                ],
                              ),
                            ),
                          ),
          ),
        ],
      ),
    );
  }
}
