import { useRoute, Link } from "wouter";
import { useGetProduct, getGetProductQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Separator } from "@/components/ui/separator";
import { ArrowLeft, Star, ShoppingBag, Truck, Shield, CheckCircle2, XCircle } from "lucide-react";

export default function ProductDetail() {
  const [, params] = useRoute("/products/:id");
  const productId = params?.id ? parseInt(params.id, 10) : 0;

  const { data: product, isLoading, isError } = useGetProduct(productId, {
    query: {
      queryKey: getGetProductQueryKey(productId),
      enabled: !!productId
    }
  });

  const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

  if (isLoading) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-7xl">
        <Button variant="ghost" className="mb-6" disabled><ArrowLeft className="mr-2 h-4 w-4" /> Back</Button>
        <div className="grid md:grid-cols-2 gap-10">
          <Skeleton className="aspect-square w-full rounded-xl" />
          <div className="space-y-6">
            <div>
              <Skeleton className="h-6 w-24 mb-2" />
              <Skeleton className="h-10 w-3/4 mb-4" />
              <Skeleton className="h-8 w-32" />
            </div>
            <Skeleton className="h-32 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </div>
      </div>
    );
  }

  if (isError || !product) {
    return (
      <div className="container mx-auto px-4 py-20 text-center max-w-2xl">
        <h2 className="text-2xl font-bold mb-2">Product not found</h2>
        <p className="text-muted-foreground mb-6">The product you're looking for doesn't exist or has been removed.</p>
        <Link href="/">
          <Button><ArrowLeft className="mr-2 h-4 w-4" /> Back to Catalog</Button>
        </Link>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-7xl">
      <Link href="/">
        <Button variant="ghost" className="mb-6 -ml-4 text-muted-foreground hover:text-foreground">
          <ArrowLeft className="mr-2 h-4 w-4" /> Back to Catalog
        </Button>
      </Link>

      <div className="grid md:grid-cols-2 gap-10 lg:gap-16">
        {/* Product Image */}
        <div className="space-y-4">
          <div className="aspect-square rounded-2xl overflow-hidden bg-muted border flex items-center justify-center relative">
            {product.imageUrl ? (
              <img 
                src={product.imageUrl} 
                alt={product.name} 
                className="w-full h-full object-cover"
              />
            ) : (
              <ShoppingBag className="h-20 w-20 text-muted-foreground/30" />
            )}
            {!product.available && (
              <div className="absolute inset-0 bg-background/60 backdrop-blur-sm flex items-center justify-center">
                <Badge variant="destructive" className="text-xl px-6 py-2 uppercase tracking-widest">Out of Stock</Badge>
              </div>
            )}
          </div>
        </div>

        {/* Product Info */}
        <div className="flex flex-col justify-center">
          <div className="mb-6">
            <div className="flex items-center space-x-2 mb-3">
              <span className="text-sm font-semibold tracking-wider text-muted-foreground uppercase">{product.brand}</span>
              <span className="text-muted-foreground/40">•</span>
              <span className="text-sm text-muted-foreground">{product.category}</span>
            </div>
            
            <h1 className="text-4xl font-extrabold tracking-tight lg:text-5xl mb-4">{product.name}</h1>
            
            <div className="flex items-center space-x-4">
              <div className="flex items-center bg-secondary px-3 py-1 rounded-full w-fit">
                <span className="font-medium mr-1">{product.rating.toFixed(1)}</span>
                <Star className="h-4 w-4 fill-primary text-primary" />
              </div>
              <span className="text-sm text-muted-foreground">SKU: <span className="font-mono">{product.sku}</span></span>
            </div>
          </div>

          <div className="mb-6">
            <span className="text-4xl font-bold">{formatCurrency(product.price)}</span>
          </div>

          <p className="text-base text-muted-foreground leading-relaxed mb-8">
            {product.description}
          </p>

          <Separator className="mb-6" />

          <div className="space-y-6 mb-8">
            <div className="flex items-center space-x-3 text-sm">
              {product.available ? (
                <>
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                  <span className="font-medium text-green-600 dark:text-green-500">In Stock</span>
                  <span className="text-muted-foreground">({product.stock} units available)</span>
                </>
              ) : (
                <>
                  <XCircle className="h-5 w-5 text-destructive" />
                  <span className="font-medium text-destructive">Out of Stock</span>
                </>
              )}
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="flex items-center space-x-3 text-sm text-muted-foreground">
                <Truck className="h-5 w-5" />
                <span>Free shipping on orders over $50</span>
              </div>
              <div className="flex items-center space-x-3 text-sm text-muted-foreground">
                <Shield className="h-5 w-5" />
                <span>2-year extended warranty</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4 mt-auto">
            <Button size="lg" className="flex-1 text-base h-14" disabled={!product.available}>
              <ShoppingBag className="mr-2 h-5 w-5" />
              {product.available ? "Add to Cart" : "Out of Stock"}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
