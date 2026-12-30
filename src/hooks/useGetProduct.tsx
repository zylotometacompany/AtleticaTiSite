import {slug} from "../service/tenant";
import {
  useCallback,
  useEffect,
  useState,
} from "react";
import { api } from "../service/api";


export type ProductSize =
  | "PP" | "XGG"
  | "P"
  | "M"
  | "G"
  | "GG"
  | "UNICO";

export interface ProductVariant {
  id: string;
  size: ProductSize;
  stock: number;
  available: boolean;
}

export interface Product {
  id: string;
  code: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  active: boolean;

  totalStock: number;
  available: boolean;

  variants: ProductVariant[];
}

interface StoreResponse {
  hasNext: boolean;
  atletica: {
    id: string;
    name: string;
    slug: string;
  };

  products: Product[];
}

export function useGetProducts(page=1) {
  const [hasNext,setHasNext] = useState(false);
  const [products, setProducts] =
    useState<Product[]>([]);

  const [atletica, setAtletica] =
    useState<StoreResponse["atletica"] | null>(
      null,
    );

  const [isLoading, setIsLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const getProducts =
    useCallback(async () => {
      try {
        setIsLoading(true);
        setError(null);

        const response =
          await api.get<StoreResponse>(
            `/store/${slug}/products`,{params:{page}},
          );



        setHasNext(response.data.hasNext);
        setProducts(
          response.data.products,
        );

        setAtletica(
          response.data.atletica,
        );

        return response.data;
      } catch (error) {
        const message =
          error instanceof Error
            ? error.message
            : "Não foi possível carregar os produtos.";

        setError(message);
        setProducts([]);
        setAtletica(null);

        return null;
      } finally {
        setIsLoading(false);
      }
    }, [page]);

  useEffect(() => {
    getProducts();
  }, [getProducts]);

  return {
    products,
    hasNext,
    atletica,
    isLoading,
    error,
    refetch: getProducts,
  };
}
