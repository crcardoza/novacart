package dev.crcardoza.novacart;

import java.util.*;
import java.util.stream.Collectors;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import static dev.crcardoza.novacart.Shop.*;
import static org.springframework.http.HttpStatus.*;

@Service
@Transactional
class StoreService {
    private static final long TTL = 30*60*1000L;
    private final JdbcTemplate db;

    StoreService(JdbcTemplate db) { this.db=db; }

    @Scheduled(fixedDelay=60000)
    public void cleanup() {
        db.update("DELETE FROM nova_shop WHERE expires_at <= ?",System.currentTimeMillis());
    }

    public UUID create() {
        UUID id=UUID.randomUUID();
        db.update("INSERT INTO nova_shop(id,mode_name,expires_at) VALUES (?,'CUSTOMER',?)",id,System.currentTimeMillis()+TTL);
        for (Product p:CATALOG) {
            db.update("INSERT INTO nova_inventory(shop_id,sku,units) VALUES(?,?,?)",id,p.sku(),p.stock());
        }
        return id;
    }

    // Serialize writes for just this visitor. Never lock another visitor's cart.
    private Role lock(UUID id) {
        List<Role> roles=db.query("SELECT mode_name FROM nova_shop WHERE id=? AND expires_at>? FOR UPDATE",
                (rs,n)->Role.valueOf(rs.getString(1)),id,System.currentTimeMillis());
        if (roles.isEmpty()) throw new Fault(UNAUTHORIZED,"EXPIRED");
        return roles.getFirst();
    }

    private void require(UUID id,Role role) {
        if (lock(id)!=role) throw new Fault(FORBIDDEN,"ROLE");
    }

    public Snapshot store(UUID id) {
        Role role=lock(id);
        return new Snapshot(role,products(id),orders(id));
    }

    public Snapshot switchMode(UUID id,Role role) {
        lock(id);
        db.update("UPDATE nova_shop SET mode_name=? WHERE id=?",role.name(),id);
        return store(id);
    }

    public Snapshot setStock(UUID id,Stock update) {
        require(id,Role.ADMIN);
        int changed=db.update("""
                UPDATE nova_inventory SET units=?,revision=revision+1
                WHERE shop_id=? AND sku=? AND revision=?
                """,update.stock(),id,update.sku(),update.revision());
        if (changed==0) throw new Fault(CONFLICT,"STALE");
        return store(id);
    }

    private List<Product> products(UUID id) {
        var products=new ArrayList<Product>();
        var bySku=CATALOG.stream().collect(Collectors.toMap(Product::sku,p->p));
        db.query("SELECT sku,units,revision FROM nova_inventory WHERE shop_id=?",rs->{
            Product p=bySku.get(rs.getString(1));
            products.add(new Product(p.sku(),p.name(),p.price(),rs.getInt(2),rs.getInt(3)));
        },id);
        products.sort(Comparator.comparingInt(p->CATALOG.indexOf(bySku.get(p.sku()))));
        return products;
    }

    private List<Order> orders(UUID id) {
        var lines=new HashMap<Integer,List<Item>>();
        db.query("SELECT order_no,sku,quantity,unit_price FROM nova_item WHERE shop_id=? ORDER BY sku",rs->{
            lines.computeIfAbsent(rs.getInt(1),k->new ArrayList<>())
                    .add(new Item(rs.getString(2),rs.getInt(3),rs.getInt(4)));
        },id);
        return db.query("""
                SELECT order_no,order_state,created_at FROM nova_order WHERE shop_id=? ORDER BY order_no DESC
                """,(rs,n)->Order.from(rs.getInt(1),Status.valueOf(rs.getString(2)),rs.getLong(3),lines.get(rs.getInt(1))),id);
    }

    private Order find(UUID id,int number) {
        return orders(id).stream().filter(o->o.number()==number).findFirst()
                .orElseThrow(()->new Fault(NOT_FOUND,"UNKNOWN"));
    }

    public Snapshot advance(UUID id,Advance update) {
        require(id,Role.ADMIN);
        Status current=find(id,update.number()).status();
        if (current==update.status()) return store(id);
        if (!current.canAdvance(update.status())) throw new Fault(CONFLICT,"STALE");
        db.update("UPDATE nova_order SET order_state=? WHERE shop_id=? AND order_no=?",
                update.status().name(),id,update.number());
        return store(id);
    }

    public Order checkout(UUID id,Checkout checkout) {
        require(id,Role.CUSTOMER);
        var requested=checkout.quantities();
        var existing=db.query("SELECT order_no FROM nova_order WHERE shop_id=? AND idempotency=?",
                (rs,n)->rs.getInt(1),id,checkout.key());
        if (!existing.isEmpty()) {
            Order prior=find(id,existing.getFirst());
            prior.requireMatch(requested,checkout.payment());
            return prior;
        }
        var items=priceCart(products(id),requested);
        if (checkout.payment()==Payment.DECLINE) throw new Fault(PAYMENT_REQUIRED,"DECLINED");
        return commitOrder(id,checkout.key(),items);
    }

    private static List<Item> priceCart(List<Product> products,Map<String,Integer> requested) {
        var result=new ArrayList<Item>();
        for (Product product:products) {
            Integer count=requested.get(product.sku());
            if (count==null) continue;
            if (count>product.stock()) throw new Fault(CONFLICT,"STOCK");
            result.add(new Item(product.sku(),count,product.price()));
        }
        if (requested.size()!=result.size()) throw new Fault(BAD_REQUEST,"INVALID");
        return result;
    }

    private Order commitOrder(UUID id,UUID key,List<Item> items) {
        int number=Objects.requireNonNull(db.queryForObject("SELECT next_number FROM nova_shop WHERE id=?",Integer.class,id));
        if (number>50) throw new Fault(TOO_MANY_REQUESTS,"LIMIT");
        db.update("UPDATE nova_shop SET next_number=next_number+1 WHERE id=?",id);
        db.update("""
                INSERT INTO nova_order(shop_id,order_no,idempotency,created_at,order_state)
                VALUES (?,?,?,?,'PAID')
                """,id,number,key,System.currentTimeMillis());
        for (Item item:items) {
            db.update("UPDATE nova_inventory SET units=units-?,revision=revision+1 WHERE shop_id=? AND sku=?",
                    item.quantity(),id,item.sku());
            db.update("INSERT INTO nova_item(shop_id,order_no,sku,quantity,unit_price) VALUES(?,?,?,?,?)",
                    id,number,item.sku(),item.quantity(),item.price());
        }
        return find(id,number);
    }
}
