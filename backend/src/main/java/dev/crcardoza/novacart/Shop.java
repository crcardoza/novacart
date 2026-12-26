package dev.crcardoza.novacart;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.http.HttpStatus;

final class Shop {
    enum Role { CUSTOMER, ADMIN }
    enum Payment { APPROVE, DECLINE }
    enum Status {
        PAID, PACKED, SHIPPED;
        boolean canAdvance(Status next) {
            return switch (this) {
                case PAID -> next == PACKED;
                case PACKED -> next == SHIPPED;
                case SHIPPED -> false;
            };
        }
    }
    record Product(String sku, String name, int price, int stock, int revision) {}
    static final List<Product> CATALOG = List.of(
            new Product("keys","Studio Keys",4900,6,0),
            new Product("wave","Wave Headphones",8900,8,0),
            new Product("halo","Halo Light",6500,4,0),
            new Product("orbit","Orbit Mouse",3200,8,0),
            new Product("echo","Echo Speaker",5450,7,0),
            new Product("stand","Arc Stand",2850,5,0));
    record Line(@NotBlank @Size(max=20) String sku,@Min(1) @Max(50) int quantity) {}
    record Checkout(@NotNull UUID key, @NotNull Payment payment,
                    @NotEmpty @Size(max=6) List<@Valid @NotNull Line> items) {
        Map<String,Integer> quantities() {
            var cart = new TreeMap<String,Integer>();
            for (var line:items) {
                if (cart.put(line.sku(),line.quantity()) != null) throw new Fault(HttpStatus.BAD_REQUEST,"INVALID");
            }
            return cart;
        }
    }
    record ChangeRole(@NotNull Role role) {}
    record Stock(@NotBlank @Size(max=20) String sku, @NotNull @Min(0) @Max(999) Integer stock,
                 @NotNull @Min(0) Integer revision) {}
    record Advance(@Min(1) int number, @NotNull Status status) {}
    record Item(String sku,int quantity,int price) {}
    record Order(int number, Status status,long createdAt,List<Item> items,int total) {
        static Order from(int number,Status status,long createdAt,List<Item> items) {
            int total=items.stream().mapToInt(i->i.quantity()*i.price()).sum();
            return new Order(number,status,createdAt,List.copyOf(items),total);
        }
        void requireMatch(Map<String,Integer> requested,Payment payment) {
            var original=new TreeMap<String,Integer>();
            items.forEach(i->original.put(i.sku(),i.quantity()));
            if (!original.equals(requested) || payment!=Payment.APPROVE) {
                throw new Fault(HttpStatus.CONFLICT,"KEY_REUSED");
            }
        }
    }
    record Snapshot(Role role, List<Product> products,List<Order> orders) {}
    static final class Fault extends RuntimeException {
        final HttpStatus status;
        Fault(HttpStatus status,String code) {super(code);this.status=status;}
    }
    private Shop() {}
}
