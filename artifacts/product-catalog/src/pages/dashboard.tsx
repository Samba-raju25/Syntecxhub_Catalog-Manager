import { useEffect } from "react";
import { useLocation, Link } from "wouter";
import { 
  useGetProductStats, 
  useGetCategorySummary, 
  useGetTopRated,
  getGetProductStatsQueryKey,
  getGetCategorySummaryQueryKey,
  getGetTopRatedQueryKey
} from "@workspace/api-client-react";
import { useAuth } from "@/lib/auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Package, DollarSign, Star, TrendingUp, BarChart3, Box, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const [, setLocation] = useLocation();

  useEffect(() => {
    if (!isAuthLoading && !user) {
      setLocation("/login");
    }
  }, [user, isAuthLoading, setLocation]);

  const { data: stats, isLoading: isStatsLoading } = useGetProductStats({
    query: { queryKey: getGetProductStatsQueryKey(), enabled: !!user }
  });
  
  const { data: categorySummary, isLoading: isCategoryLoading } = useGetCategorySummary({
    query: { queryKey: getGetCategorySummaryQueryKey(), enabled: !!user }
  });
  
  const { data: topRated, isLoading: isTopRatedLoading } = useGetTopRated({
    query: { queryKey: getGetTopRatedQueryKey(), enabled: !!user }
  });

  if (isAuthLoading || !user) {
    return <div className="p-8 flex justify-center"><Skeleton className="h-8 w-64" /></div>;
  }

  const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  const formatNumber = (val: number) => new Intl.NumberFormat('en-US').format(val);

  return (
    <div className="flex-1 space-y-4 p-8 pt-6 max-w-7xl mx-auto">
      <div className="flex items-center justify-between space-y-2">
        <h2 className="text-3xl font-bold tracking-tight">Dashboard</h2>
        <div className="flex items-center space-x-2">
          <Link href="/admin">
            <Button>Manage Products</Button>
          </Link>
        </div>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isStatsLoading ? <Skeleton className="h-8 w-20" /> : formatNumber(stats?.totalProducts || 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              Across all categories
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Inventory Value</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isStatsLoading ? <Skeleton className="h-8 w-28" /> : formatCurrency((stats?.avgPrice || 0) * (stats?.totalStock || 0))}
            </div>
            <p className="text-xs text-muted-foreground">
              Based on average price × total stock
            </p>
          </CardContent>
        </Card>
        
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Stock Items</CardTitle>
            <Box className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isStatsLoading ? <Skeleton className="h-8 w-20" /> : formatNumber(stats?.totalStock || 0)}
            </div>
            <p className="text-xs text-muted-foreground">
              Units currently in warehouse
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Average Rating</CardTitle>
            <Star className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {isStatsLoading ? <Skeleton className="h-8 w-16" /> : (stats?.avgRating || 0).toFixed(1)} / 5.0
            </div>
            <p className="text-xs text-muted-foreground">
              Global catalog average
            </p>
          </CardContent>
        </Card>
      </div>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-7">
        <Card className="col-span-4">
          <CardHeader>
            <CardTitle>Category Breakdown</CardTitle>
            <CardDescription>
              Inventory metrics distributed by category
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isCategoryLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map(i => (
                  <Skeleton key={i} className="h-12 w-full" />
                ))}
              </div>
            ) : (
              <div className="space-y-4">
                {categorySummary?.map((cat) => (
                  <div key={cat.category} className="flex items-center justify-between">
                    <div className="space-y-1">
                      <p className="text-sm font-medium leading-none">{cat.category}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatNumber(cat.productCount)} products
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{formatCurrency(cat.avgPrice)} avg</p>
                      <p className="text-sm text-muted-foreground">{formatNumber(cat.totalStock)} in stock</p>
                    </div>
                  </div>
                ))}
                {(!categorySummary || categorySummary.length === 0) && (
                  <div className="py-8 text-center text-muted-foreground">No category data available</div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
        
        <Card className="col-span-3">
          <CardHeader>
            <CardTitle>Top Rated Products</CardTitle>
            <CardDescription>
              Highest rated items in your catalog
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isTopRatedLoading ? (
              <div className="space-y-4">
                {[1, 2, 3, 4, 5].map(i => (
                  <div key={i} className="flex items-center space-x-4">
                    <Skeleton className="h-12 w-12 rounded-md" />
                    <div className="space-y-2 flex-1">
                      <Skeleton className="h-4 w-[200px]" />
                      <Skeleton className="h-4 w-[100px]" />
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="space-y-6">
                {topRated?.map((product) => (
                  <div key={product.id} className="flex items-center group">
                    <div className="h-12 w-12 rounded-md bg-muted overflow-hidden shrink-0 border">
                      {product.imageUrl ? (
                        <img src={product.imageUrl} alt={product.name} className="h-full w-full object-cover" />
                      ) : (
                        <Package className="h-6 w-6 m-3 text-muted-foreground" />
                      )}
                    </div>
                    <div className="ml-4 space-y-1 flex-1 min-w-0">
                      <Link href={`/products/${product.id}`} className="text-sm font-medium leading-none hover:underline truncate block">
                        {product.name}
                      </Link>
                      <div className="flex items-center text-sm text-muted-foreground">
                        <span className="truncate">{product.brand} • {product.category}</span>
                      </div>
                    </div>
                    <div className="ml-auto font-medium text-sm flex items-center space-x-1">
                      <span>{product.rating.toFixed(1)}</span>
                      <Star className="h-3.5 w-3.5 fill-yellow-400 text-yellow-400" />
                    </div>
                  </div>
                ))}
                {(!topRated || topRated.length === 0) && (
                  <div className="py-8 text-center text-muted-foreground">No top rated products</div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
