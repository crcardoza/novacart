package dev.crcardoza.novacart;

import java.net.URI;
import java.net.http.*;
import java.util.*;
import java.util.concurrent.*;
import java.util.stream.IntStream;
import org.junit.jupiter.api.*;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import static org.assertj.core.api.Assertions.assertThat;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
class StoreHttpTest {
    @LocalServerPort int port;
    final HttpClient http=HttpClient.newHttpClient();
    final JsonMapper json=JsonMapper.builder().build();
    String cookie;
    static final String ADMIN = "{\"role\":\"ADMIN\"}";
    static final String CUSTOMER = "{\"role\":\"CUSTOMER\"}";
    static final String UPDATE = "{\"sku\":\"keys\",\"stock\":12,\"revision\":0}";

    @BeforeEach void openStore() throws Exception {
        cookie=null;
        var r=http.send(request("store",null).build(),HttpResponse.BodyHandlers.ofString());
        assertThat(r.statusCode()).isEqualTo(200);
        cookie=r.headers().firstValue("set-cookie").orElseThrow().split(";")[0];
        assertThat(cookie).startsWith("NOVASESSION=");
    }

    @Test void serverPricesOrdersAndRejectsChangedRetries() throws Exception {
        UUID key=UUID.randomUUID();
        var payload=checkout(key,2);
        var paid=call("checkout",payload,200);
        assertThat(paid.get("total").asInt()).isEqualTo(9800);
        assertThat(paid.get("status").asString()).isEqualTo("PAID");
        assertThat(call("checkout",payload,200)).isEqualTo(paid);
        call("checkout",checkout(key,1),409);
        assertThat(store().get("orders").size()).isEqualTo(1);
        assertThat(stock()).isEqualTo(4);
    }

    @Test void validatesLinesAndRollsBackFailures() throws Exception {
        for(int n:new int[]{-1,0,100}) call("checkout",checkout(UUID.randomUUID(),n),400);
        var payload=checkout(UUID.randomUUID(),1);
        call("checkout",payload.replace("keys","unknown"),400);
        call("checkout",payload.replace("APPROVE","DECLINE"),402);
        call("checkout",payload.replace("1}]", "1},{\"sku\":\"keys\",\"quantity\":2}]"),400);
        call("checkout",payload.replace("1}]", "1},{\"sku\":\"halo\",\"quantity\":50}]"),409);
        assertThat(stock()).isEqualTo(6);
        assertThat(store().get("orders").size()).isZero();
    }

    @Test void rejectsCoercionAndClientPrices() throws Exception {
        String payload=checkout(UUID.randomUUID(),1);
        for(var value:List.of("1.7","\"1\"","1,\"price\":1")) {
            call("checkout",payload.replace("1}]",value+"}]"),400);
        }
        call("checkout",payload.replace("\"APPROVE\"","0"),400);
        assertThat(stock()).isEqualTo(6);
    }

    @Test void repricesMultipleItemsAndHonoursReorderedRetries() throws Exception {
        String original=checkout(UUID.randomUUID(),2);
        String keyboard="{\"sku\":\"keys\",\"quantity\":2}";
        String speaker="{\"sku\":\"echo\",\"quantity\":3}";
        var first=call("checkout",original.replace(keyboard,keyboard+","+speaker),200);
        assertThat(first.get("total").asInt()).isEqualTo(26150);
        var retry=call("checkout",original.replace(keyboard,speaker+","+keyboard),200);
        assertThat(retry.get("total").asInt()).isEqualTo(26150);
        assertThat(stock()).isEqualTo(4);
    }

    @Test void repeatedParallelCheckoutCommitsOnce() throws Exception {
        String payload=checkout(UUID.randomUUID(),1);
        assertThat(race(i->payload)).containsOnly(200);
        assertThat(stock()).isEqualTo(5);
        assertThat(store().get("orders").size()).isEqualTo(1);
    }

    @Test void distinctParallelOrdersCannotOversell() throws Exception {
        assertThat(race(i->checkout(UUID.randomUUID(),4))).containsExactlyInAnyOrder(200,409,409,409);
        assertThat(stock()).isEqualTo(2);
    }

    @Test void isolatesRolesInventoryAndCustomers() throws Exception {
        call("stock",UPDATE,403);
        call("role",ADMIN,200);
        call("checkout",checkout(UUID.randomUUID(),1),403);
        call("stock",UPDATE,200);
        call("stock",UPDATE,409);
        assertThat(stock()).isEqualTo(12);
        openStore();
        assertThat(stock()).isEqualTo(6);
        assertThat(store().get("role").asString()).isEqualTo("CUSTOMER");
    }

    @Test void onlyAdminCanFulfilOrdersInSequence() throws Exception {
        call("checkout",checkout(UUID.randomUUID(),1),200);
        String packed="{\"number\":1,\"status\":\"PACKED\"}";
        String shipped=packed.replace("PACKED","SHIPPED");
        call("advance",packed,403);
        call("role",ADMIN,200);
        call("advance",shipped,409);
        call("advance",packed,200);
        call("advance",shipped,200);
        call("advance",packed,409);
        call("role",CUSTOMER,200);
        assertThat(store().get("orders").get(0).get("status").asString()).isEqualTo("SHIPPED");
        openStore();
        call("role",ADMIN,200);
        call("advance",packed,404);
    }

    @Test void everyOrderTransitionIsExplicit() {
        for (var from:Shop.Status.values()) {
            for (var to:Shop.Status.values()) {
                boolean allowed=Set.of("PAID-PACKED","PACKED-SHIPPED").contains(from+"-"+to);
                assertThat(from.canAdvance(to)).as("%s to %s",from,to).isEqualTo(allowed);
            }
        }
    }

    @Test void refusesCrossOriginWrites() throws Exception {
        var req=request("role",ADMIN).setHeader("Origin","https://example.com").build();
        assertThat(http.send(req,HttpResponse.BodyHandlers.ofString()).statusCode()).isEqualTo(403);
    }

    List<Integer> race(java.util.function.IntFunction<String> body) {
        var futures=IntStream.range(0,4).mapToObj(i->http.sendAsync(request("checkout",body.apply(i)).build(),
            HttpResponse.BodyHandlers.ofString())).toList();
        return futures.stream().map(f->f.join().statusCode()).toList();
    }

    HttpRequest.Builder request(String path,String body) {
        var r=HttpRequest.newBuilder(URI.create("http://127.0.0.1:"+port+"/api/"+path));
        if(cookie!=null) r.header("Cookie",cookie);
        if(body!=null)r.header("Origin","http://127.0.0.1:"+port).header("Content-Type","application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body));
        return r;
    }

    JsonNode call(String path,String body,int status) throws Exception {
        var r=http.send(request(path,body).build(),HttpResponse.BodyHandlers.ofString());
        assertThat(r.statusCode()).as(r.body()).isEqualTo(status);
        return json.readTree(r.body());
    }
    JsonNode store() throws Exception {return call("store",null,200);}
    int stock() throws Exception {return store().get("products").get(0).get("stock").asInt();}
    String checkout(UUID key,int qty) {
        return """
                {"key":"%s","payment":"APPROVE","items":[{"sku":"keys","quantity":%d}]}
                """.formatted(key,qty);
    }
}

