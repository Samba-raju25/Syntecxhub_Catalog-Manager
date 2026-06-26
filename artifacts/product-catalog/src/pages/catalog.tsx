import { useState, useEffect } from "react";
import { Link, useLocation } from "wouter";
import { 
  useListProducts, 
  getListProductsQueryKey
} from "@workspace/api-client-react";

import { keepPreviousData } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Search, Filter, Star, ShoppingCart, ChevronLeft, ChevronRight } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Slider } from "@/components/ui/slider";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

const CATEGORIES = ["Electronics", "Fashion", "Home", "Grocery", "Sports", "Books", "Beauty"];
const BRANDS = ["Apple", "Samsung", "Nike", "Sony", "Adidas", "LG", "Dell", "HP", "Zara", "H&M"];

export default function Catalog() {
  const [page, setPage] = useState(1);
  const limit = 12;
  
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  
  const [category, setCategory] = useState<string>("");
  const [brand, setBrand] = useState<string>("");
  const [sort, setSort] = useState<any>("");
  const [availableOnly, setAvailableOnly] = useState<boolean>(false);
  const [minRating, setMinRating] = useState<number>(0);
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 5000]);

  // Handle search debounce
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 500);
    return () => clearTimeout(timer);
  }, [search]);

  const { data, isLoading } = useListProducts(
    {
      page,
      limit,
      search: debouncedSearch || undefined,
      category: category || undefined,
      brand: brand || undefined,
      sort: sort || undefined,
      available: availableOnly ? true : undefined,
      rating: minRating > 0 ? minRating : undefined,
      minPrice: priceRange[0] > 0 ? priceRange[0] : undefined,
      maxPrice: priceRange[1] < 5000 ? priceRange[1] : undefined,
    },
    {
      query: {
        queryKey: getListProductsQueryKey(),
        placeholderData: keepPreviousData,
      }
    }
  );

  const resetFilters = () => {
    setSearch("");
    setDebouncedSearch("");
    setCategory("");
    setBrand("");
    setSort("");
    setAvailableOnly(false);
    setMinRating(0);
    setPriceRange([0, 5000]);
    setPage(1);
  };

  const formatCurrency = (val: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);

  return (
    <div className="container mx-auto px-4 md:px-6 py-8 max-w-7xl">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-8 space-y-4 md:space-y-0">
        <div>
          <h1 className="text-3xl font-bold tracking-tight mb-2">Product Catalog</h1>
          <p className="text-muted-foreground">Browse our entire collection of high-quality products.</p>
        </div>
        
        <div className="flex w-full md:w-auto items-center space-x-2">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
            <Input
              type="search"
              placeholder="Search products..."
              className="pl-9 bg-background"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
            />
          </div>
          <Select value={sort} onValueChange={setSort}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder="Sort by" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">Default</SelectItem>
              <SelectItem value="price">Price: Low to High</SelectItem>
              <SelectItem value="-price">Price: High to Low</SelectItem>
              <SelectItem value="-rating">Highest Rated</SelectItem>
              <SelectItem value="-createdAt">Newest Arrivals</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar Filters */}
        <aside className="w-full lg:w-64 shrink-0 space-y-8">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold flex items-center"><Filter className="h-4 w-4 mr-2" /> Filters</h3>
            <Button variant="ghost" size="sm" onClick={resetFilters} className="h-8 text-xs">Reset All</Button>
          </div>
          
          <div className="space-y-4">
            <h4 className="font-medium text-sm">Category</h4>
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <Checkbox 
                  id="cat-all" 
                  checked={category === ""} 
                  onCheckedChange={() => { setCategory(""); setPage(1); }} 
                />
                <Label htmlFor="cat-all" className="text-sm font-normal">All Categories</Label>
              </div>
              {CATEGORIES.map(c => (
                <div key={c} className="flex items-center space-x-2">
                  <Checkbox 
                    id={`cat-${c}`} 
                    checked={category === c} 
                    onCheckedChange={(checked) => { 
                      if(checked) { setCategory(c); setPage(1); }
                      else if(category === c) { setCategory(""); setPage(1); }
                    }} 
                  />
                  <Label htmlFor={`cat-${c}`} className="text-sm font-normal">{c}</Label>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <h4 className="font-medium text-sm">Brand</h4>
            <Select value={brand} onValueChange={(v) => { setBrand(v); setPage(1); }}>
              <SelectTrigger>
                <SelectValue placeholder="All Brands" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">All Brands</SelectItem>
                {BRANDS.map(b => (
                  <SelectItem key={b} value={b}>{b}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h4 className="font-medium text-sm">Price Range</h4>
              <span className="text-xs text-muted-foreground">{formatCurrency(priceRange[0])} - {priceRange[1] >= 5000 ? '$5,000+' : formatCurrency(priceRange[1])}</span>
            </div>
            <Slider
              min={0}
              max={5000}
              step={50}
              value={priceRange}
              onValueChange={(val) => { setPriceRange(val as [number, number]); setPage(1); }}
              className="mt-2"
            />
          </div>

          <div className="space-y-4">
            <h4 className="font-medium text-sm">Rating</h4>
            <Select value={minRating.toString()} onValueChange={(v) => { setMinRating(Number(v)); setPage(1); }}>
              <SelectTrigger>
                <SelectValue placeholder="Any Rating" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="0">Any Rating</SelectItem>
                <SelectItem value="4">4 Stars & Up</SelectItem>
                <SelectItem value="3">3 Stars & Up</SelectItem>
                <SelectItem value="2">2 Stars & Up</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-4">
            <h4 className="font-medium text-sm">Availability</h4>
            <div className="flex items-center space-x-2">
              <Checkbox 
                id="avail-only" 
                checked={availableOnly} 
                onCheckedChange={(checked) => { setAvailableOnly(!!checked); setPage(1); }} 
              />
              <Label htmlFor="avail-only" className="text-sm font-normal">In Stock Only</Label>
            </div>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="flex-1">
          {isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <Card key={i} className="overflow-hidden">
                  <Skeleton className="h-48 w-full rounded-none" />
                  <CardContent className="p-4 space-y-3">
                    <Skeleton className="h-4 w-1/4" />
                    <Skeleton className="h-5 w-3/4" />
                    <Skeleton className="h-4 w-full" />
                    <div className="flex justify-between items-center pt-2">
                      <Skeleton className="h-6 w-1/3" />
                      <Skeleton className="h-8 w-8 rounded-full" />
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : data?.products.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <ShoppingCart className="h-16 w-16 text-muted-foreground mb-4 opacity-50" />
              <h3 className="text-xl font-medium">No products found</h3>
              <p className="text-muted-foreground mt-2 max-w-md">
                We couldn't find any products matching your current filters. Try adjusting your search or resetting filters.
              </p>
              <Button variant="outline" className="mt-6" onClick={resetFilters}>Reset Filters</Button>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                {data?.products.map((product) => (
                  <Link key={product.id} href={`/products/${product.id}`}>
                    <Card className="h-full overflow-hidden hover-elevate transition-all duration-200 group cursor-pointer border border-border/50 hover:border-border">
                      <div className="aspect-[4/3] relative bg-muted overflow-hidden">
                        {product.imageUrl ? (
                          <img 
                            src={product.imageUrl} 
                            alt={product.name} 
                            className="object-cover w-full h-full group-hover:scale-105 transition-transform duration-500" 
                            loading="lazy"
                          />
                        ) : (
                          <div className="flex items-center justify-center h-full">
                            <ShoppingCart className="h-10 w-10 text-muted-foreground/30" />
                          </div>
                        )}
                        {!product.available && (
                          <div className="absolute inset-0 bg-background/60 flex items-center justify-center backdrop-blur-[2px]">
                            <Badge variant="destructive" className="text-sm font-semibold uppercase tracking-wider">Out of Stock</Badge>
                          </div>
                        )}
                      </div>
                      <CardContent className="p-5 flex flex-col h-[calc(100%-75%)]">
                        <div className="flex justify-between items-start mb-2">
                          <span className="text-xs font-medium text-muted-foreground uppercase tracking-wider">{product.brand}</span>
                          <div className="flex items-center text-xs font-medium bg-secondary px-2 py-0.5 rounded-full">
                            <Star className="h-3 w-3 mr-1 fill-primary text-primary" />
                            {product.rating.toFixed(1)}
                          </div>
                        </div>
                        <h3 className="font-semibold text-lg leading-tight line-clamp-1 group-hover:text-primary transition-colors">{product.name}</h3>
                        <p className="text-sm text-muted-foreground mt-1 line-clamp-2 flex-grow">{product.description}</p>
                        
                        <div className="flex items-center justify-between mt-4 pt-4 border-t border-border/50">
                          <span className="text-lg font-bold">{formatCurrency(product.price)}</span>
                          <span className="text-xs text-muted-foreground">{product.category}</span>
                        </div>
                      </CardContent>
                    </Card>
                  </Link>
                ))}
              </div>

              {/* Pagination */}
              {data && data.totalPages > 1 && (
                <div className="flex items-center justify-center space-x-2 mt-12">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.max(1, p - 1))}
                    disabled={page === 1}
                  >
                    <ChevronLeft className="h-4 w-4 mr-1" />
                    Prev
                  </Button>
                  
                  <div className="flex items-center space-x-1 mx-4">
                    <span className="text-sm font-medium">Page {page} of {data.totalPages}</span>
                  </div>

                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setPage(p => Math.min(data.totalPages, p + 1))}
                    disabled={page === data.totalPages}
                  >
                    Next
                    <ChevronRight className="h-4 w-4 ml-1" />
                  </Button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
