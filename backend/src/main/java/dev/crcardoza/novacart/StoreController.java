package dev.crcardoza.novacart;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpSession;
import jakarta.validation.Valid;
import java.util.*;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

import static dev.crcardoza.novacart.Shop.*;

@RestController
@RequestMapping("/api")
class StoreController {
    private final StoreService service;

    StoreController(StoreService service) {this.service=service;}

    private UUID active(HttpServletRequest request) {
        String origin=request.getHeader("Origin");
        String local="http://127.0.0.1:"+request.getLocalPort();
        if (!local.equals(origin) && !"https://carlosrcardoza.uk".equals(origin)
                && !"http://127.0.0.1:18500".equals(origin) && !"http://127.0.0.1:4211".equals(origin)) {
            throw new Fault(HttpStatus.FORBIDDEN,"ORIGIN");
        }
        HttpSession session=request.getSession(false);
        if (session==null || !(session.getAttribute("shop") instanceof UUID id)) {
            throw new Fault(HttpStatus.UNAUTHORIZED,"EXPIRED");
        }
        return id;
    }

    @GetMapping("/store")
    ResponseEntity<Snapshot> store(HttpSession session) {
        UUID id;
        synchronized (session) {
            if (session.getAttribute("shop")==null) session.setAttribute("shop",service.create());
            id=(UUID)session.getAttribute("shop");
        }
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(service.store(id));
    }

    @PostMapping("/role")
    Snapshot switchMode(HttpServletRequest req,@Valid @RequestBody ChangeRole role) {
        return service.switchMode(active(req),role.role());
    }

    @PostMapping("/stock")
    Snapshot stock(HttpServletRequest req,@Valid @RequestBody Stock stock) {
        return service.setStock(active(req),stock);
    }

    @PostMapping("/advance")
    Snapshot advance(HttpServletRequest req,@Valid @RequestBody Advance move) {
        return service.advance(active(req),move);
    }

    @PostMapping("/checkout")
    Order checkout(HttpServletRequest req,@Valid @RequestBody Checkout checkout) {
        return service.checkout(active(req),checkout);
    }

    @ExceptionHandler(Fault.class)
    ResponseEntity<Map<String,String>> fail(Fault fault,HttpServletRequest req) {
        HttpSession session=req.getSession(false);
        if (fault.status==HttpStatus.UNAUTHORIZED && session!=null) session.invalidate();
        return ResponseEntity.status(fault.status).body(Map.of("code",fault.getMessage()));
    }
}
