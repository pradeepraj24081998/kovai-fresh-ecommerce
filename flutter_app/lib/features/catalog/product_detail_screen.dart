import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/responsive/breakpoints.dart';
import '../../core/utils/formatters.dart';
import '../../core/widgets/common_widgets.dart';
import '../auth/auth_provider.dart';
import '../cart/cart_provider.dart';
import 'catalog_provider.dart';
import 'widgets/product_card.dart';

class ProductDetailScreen extends ConsumerStatefulWidget {
  const ProductDetailScreen({super.key, required this.slug});
  final String slug;

  @override
  ConsumerState<ProductDetailScreen> createState() =>
      _ProductDetailScreenState();
}

class _ProductDetailScreenState extends ConsumerState<ProductDetailScreen> {
  String? _selectedVariantId;
  int _qty = 1;

  @override
  Widget build(BuildContext context) {
    final prodAsync = ref.watch(productDetailProvider(widget.slug));
    final lang = ref.watch(localeProvider).languageCode;
    final isWide = Responsive.isWide(context);

    return Scaffold(
      appBar: AppBar(title: const Text('Product Details')),
      body: prodAsync.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => ErrorStateView(
          message: e.toString(),
          onRetry: () => ref.invalidate(productDetailProvider(widget.slug)),
        ),
        data: (product) {
          final activeVariant = product.variants.isNotEmpty
              ? product.variants.firstWhere(
                  (v) => v.id == _selectedVariantId,
                  orElse: () => product.variants.firstWhere(
                    (v) => v.isDefault,
                    orElse: () => product.variants.first,
                  ),
                )
              : null;

          final displayPrice =
              activeVariant?.sellingPrice ?? product.sellingPrice;
          final displayMrp = activeVariant?.mrp ?? product.mrp;
          final stock = activeVariant?.stockQuantity ?? product.stockQuantity;
          final images = product.galleryImages.isNotEmpty
              ? product.galleryImages
              : [product.primaryImage];

          final gallery = AspectRatio(
            aspectRatio: 1.15,
            child: PageView.builder(
              itemCount: images.length,
              itemBuilder: (_, i) => AppCachedImage(
                url: images[i],
                fit: BoxFit.contain,
                borderRadius: BorderRadius.circular(16),
              ),
            ),
          );

          final info = Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              if (product.brandName.isNotEmpty)
                Text(
                  product.brandName.toUpperCase(),
                  style: TextStyle(
                    fontSize: 12,
                    fontWeight: FontWeight.w700,
                    color: Theme.of(context).colorScheme.primary,
                  ),
                ),
              const SizedBox(height: 4),
              Text(
                product.displayName(lang),
                style: Theme.of(context)
                    .textTheme
                    .headlineSmall
                    ?.copyWith(fontWeight: FontWeight.w800),
              ),
              if (product.tamilName.isNotEmpty && lang != 'ta')
                Text(
                  product.tamilName,
                  style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                        color: Theme.of(context)
                            .colorScheme
                            .onSurface
                            .withValues(alpha: 0.65),
                      ),
                ),
              const SizedBox(height: 8),
              Row(
                children: [
                  Icon(Icons.star_rounded,
                      color: Colors.amber.shade700, size: 18),
                  const SizedBox(width: 4),
                  Text(
                    '${product.rating.toStringAsFixed(1)} (${product.reviewCount} reviews)',
                    style: const TextStyle(fontWeight: FontWeight.w600),
                  ),
                  const Spacer(),
                  StatusChip(
                    status: stock > 0 ? 'DELIVERED' : 'CANCELLED',
                    label: stock > 0 ? '$stock in stock' : 'Out of stock',
                  ),
                ],
              ),
              const SizedBox(height: 14),
              PriceTag(price: displayPrice, mrp: displayMrp, large: true),
              Text(
                'Inclusive of GST (${product.gstPercentage.toStringAsFixed(0)}%) • ${product.weightOrVolume}',
                style: Theme.of(context).textTheme.bodySmall,
              ),
              if (product.variants.isNotEmpty) ...[
                const SizedBox(height: 16),
                const Text(
                  'Choose Pack Size',
                  style: TextStyle(fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 8),
                Wrap(
                  spacing: 8,
                  runSpacing: 8,
                  children: [
                    for (final v in product.variants)
                      ChoiceChip(
                        label: Text(
                            '${v.name} — ${formatInr(v.sellingPrice)}'),
                        selected: activeVariant?.id == v.id,
                        onSelected: (_) =>
                            setState(() => _selectedVariantId = v.id),
                      ),
                  ],
                ),
              ],
              const SizedBox(height: 18),
              Row(
                children: [
                  Container(
                    decoration: BoxDecoration(
                      border: Border.all(
                        color: Theme.of(context).colorScheme.outlineVariant,
                      ),
                      borderRadius: BorderRadius.circular(10),
                    ),
                    child: Row(
                      children: [
                        IconButton(
                          icon: const Icon(Icons.remove),
                          onPressed: _qty > 1
                              ? () => setState(() => _qty--)
                              : null,
                        ),
                        Text(
                          '$_qty',
                          style: const TextStyle(
                            fontSize: 16,
                            fontWeight: FontWeight.w700,
                          ),
                        ),
                        IconButton(
                          icon: const Icon(Icons.add),
                          onPressed: _qty < stock &&
                                  _qty < product.maxOrderQuantity
                              ? () => setState(() => _qty++)
                              : null,
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(width: 12),
                  Expanded(
                    child: FilledButton.icon(
                      icon: const Icon(Icons.add_shopping_cart_rounded),
                      label: Text(
                        'Add • ${formatInr(displayPrice * _qty)}',
                      ),
                      onPressed: stock <= 0
                          ? null
                          : () async {
                              final err = await ref
                                  .read(cartProvider.notifier)
                                  .addToCart(
                                    productId: product.id,
                                    variantId: activeVariant?.id,
                                    quantity: _qty,
                                  );
                              if (context.mounted) {
                                ScaffoldMessenger.of(context).showSnackBar(
                                  SnackBar(
                                    content: Text(err ?? 'Added to cart!'),
                                  ),
                                );
                              }
                            },
                    ),
                  ),
                ],
              ),
              if (product.shortDescription.isNotEmpty ||
                  product.longDescription.isNotEmpty) ...[
                const Divider(height: 32),
                Text(
                  'Description',
                  style: Theme.of(context)
                      .textTheme
                      .titleMedium
                      ?.copyWith(fontWeight: FontWeight.w700),
                ),
                const SizedBox(height: 6),
                Text(
                  product.longDescription.isNotEmpty
                      ? product.longDescription
                      : product.shortDescription,
                ),
              ],
            ],
          );

          final hPad = Responsive.horizontalPadding(context);
          return ListView(
            padding: EdgeInsets.all(hPad),
            children: [
              if (isWide)
                Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Expanded(child: gallery),
                    const SizedBox(width: 28),
                    Expanded(child: info),
                  ],
                )
              else ...[
                gallery,
                const SizedBox(height: 16),
                info,
              ],
              const Divider(height: 36),
              _ReviewsSection(productId: product.id),
              const Divider(height: 36),
              _RecommendationsSection(slug: product.slug),
            ],
          );
        },
      ),
    );
  }
}

class _ReviewsSection extends ConsumerWidget {
  const _ReviewsSection({required this.productId});
  final String productId;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final reviewsAsync = ref.watch(productReviewsProvider(productId));
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'Customer Reviews',
          style: Theme.of(context)
              .textTheme
              .titleMedium
              ?.copyWith(fontWeight: FontWeight.w800),
        ),
        const SizedBox(height: 10),
        reviewsAsync.when(
          loading: () => const LinearProgressIndicator(),
          error: (_, _) => const Text('Unable to load reviews.'),
          data: (reviews) => reviews.isEmpty
              ? const Text('No reviews yet. Be the first to review!')
              : Column(
                  children: [
                    for (final r in reviews)
                      Card(
                        margin: const EdgeInsets.only(bottom: 8),
                        child: ListTile(
                          title: Row(
                            children: [
                              Expanded(
                                child: Text(
                                  r.title.isNotEmpty ? r.title : r.userName,
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w700),
                                ),
                              ),
                              Text('⭐ ${r.rating}'),
                            ],
                          ),
                          subtitle: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(r.comment),
                              const SizedBox(height: 4),
                              Text(
                                r.isVerifiedPurchase
                                    ? '${r.userName} • Verified Purchase'
                                    : r.userName,
                                style: const TextStyle(fontSize: 11),
                              ),
                            ],
                          ),
                        ),
                      ),
                  ],
                ),
        ),
      ],
    );
  }
}

class _RecommendationsSection extends ConsumerWidget {
  const _RecommendationsSection({required this.slug});
  final String slug;

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final recsAsync = ref.watch(productRecommendationsProvider(slug));
    return recsAsync.when(
      loading: () => const SizedBox.shrink(),
      error: (_, _) => const SizedBox.shrink(),
      data: (items) {
        if (items.isEmpty) return const SizedBox.shrink();
        return Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'You May Also Like',
              style: Theme.of(context)
                  .textTheme
                  .titleMedium
                  ?.copyWith(fontWeight: FontWeight.w800),
            ),
            const SizedBox(height: 10),
            SizedBox(
              height: 250,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: items.length,
                separatorBuilder: (_, _) => const SizedBox(width: 10),
                itemBuilder: (_, i) => SizedBox(
                  width: 165,
                  child: ProductCard(product: items[i]),
                ),
              ),
            ),
          ],
        );
      },
    );
  }
}
