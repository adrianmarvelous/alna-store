import { create } from 'zustand';
import { persist } from 'zustand/middleware';

export interface CartLine {
    productId: number;
    name: string;
    price: number;
    qty: number;
    stock: number;
    unit: string;
    discount: number;
}

export interface CartProduct {
    id: number;
    name: string;
    sell_price: number | string;
    stock: number;
    unit: string;
}

interface CartState {
    lines: CartLine[];
    add: (product: CartProduct) => void;
    increment: (productId: number) => void;
    decrement: (productId: number) => void;
    setQty: (productId: number, qty: number) => void;
    setDiscount: (productId: number, discount: number) => void;
    remove: (productId: number) => void;
    clear: () => void;
}

export const useCartStore = create<CartState>()(
    persist(
        (set) => ({
            lines: [],
            add: (product) =>
                set((state) => {
                    const existing = state.lines.find((line) => line.productId === product.id);

                    if (existing) {
                        return {
                            lines: state.lines.map((line) =>
                                line.productId === product.id
                                    ? { ...line, qty: Math.min(line.qty + 1, product.stock) }
                                    : line,
                            ),
                        };
                    }

                    if (product.stock < 1) return state;

                    return {
                        lines: [
                            ...state.lines,
                            {
                                productId: product.id,
                                name: product.name,
                                price: Number(product.sell_price),
                                qty: 1,
                                stock: product.stock,
                                unit: product.unit,
                                discount: 0,
                            },
                        ],
                    };
                }),
            increment: (productId) =>
                set((state) => ({
                    lines: state.lines.map((line) =>
                        line.productId === productId ? { ...line, qty: Math.min(line.qty + 1, line.stock) } : line,
                    ),
                })),
            decrement: (productId) =>
                set((state) => ({
                    lines: state.lines
                        .map((line) => (line.productId === productId ? { ...line, qty: line.qty - 1 } : line))
                        .filter((line) => line.qty > 0),
                })),
            setQty: (productId, qty) =>
                set((state) => ({
                    lines: state.lines
                        .map((line) =>
                            line.productId === productId
                                ? { ...line, qty: Math.max(1, Math.min(qty || 1, line.stock)) }
                                : line,
                        )
                        .filter((line) => line.qty > 0),
                })),
            setDiscount: (productId, discount) =>
                set((state) => ({
                    lines: state.lines.map((line) =>
                        line.productId === productId
                            ? { ...line, discount: Math.max(0, Math.min(discount || 0, line.price * line.qty)) }
                            : line,
                    ),
                })),
            remove: (productId) =>
                set((state) => ({ lines: state.lines.filter((line) => line.productId !== productId) })),
            clear: () => set({ lines: [] }),
        }),
        { name: 'alana-cart', version: 1 },
    ),
);

export function cartSubtotal(lines: CartLine[]): number {
    return lines.reduce((total, line) => total + line.price * line.qty - line.discount, 0);
}

export function cartQty(lines: CartLine[], productId: number): number {
    return lines.find((line) => line.productId === productId)?.qty ?? 0;
}

export function cartItemCount(lines: CartLine[]): number {
    return lines.reduce((total, line) => total + line.qty, 0);
}
