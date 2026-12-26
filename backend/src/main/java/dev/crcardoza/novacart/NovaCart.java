package dev.crcardoza.novacart;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class NovaCart {
    public static void main(String[] args) {
        SpringApplication.run(NovaCart.class, args);
    }
}
