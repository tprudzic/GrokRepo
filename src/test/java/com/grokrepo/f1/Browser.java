package com.grokrepo.f1;

import io.github.bonigarcia.wdm.WebDriverManager;
import org.openqa.selenium.Dimension;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.events.EventFiringDecorator;

import java.time.Duration;

public final class Browser {

    public static final String BASE_URL = "https://tprudzic.github.io/GrokRepo/";

    private static final ThreadLocal<WebDriver> DRIVERS = new ThreadLocal<>();

    private Browser() {
    }

    public static void start() {
        quit();
        WebDriverManager.chromedriver().setup();
        WebDriver driver = new EventFiringDecorator<WebDriver>(new PageLogger())
                .decorate(new ChromeDriver(chromeOptions()));
        DRIVERS.set(driver);
        driver.manage().timeouts().pageLoadTimeout(Duration.ofSeconds(30));
        driver.manage().window().setSize(new Dimension(1920, 1080));
    }

    public static WebDriver driver() {
        WebDriver driver = DRIVERS.get();
        if (driver == null) {
            throw new IllegalStateException("WebDriver has not been started");
        }
        return driver;
    }

    public static void quit() {
        WebDriver driver = DRIVERS.get();
        if (driver == null) {
            return;
        }
        try {
            driver.quit();
        } finally {
            DRIVERS.remove();
        }
    }

    private static ChromeOptions chromeOptions() {
        ChromeOptions options = new ChromeOptions();
        options.addArguments("--window-size=1920,1080");
        options.addArguments("--disable-search-engine-choice-screen");
        String chromeBinary = System.getenv("CHROME_BIN");
        if (chromeBinary != null && !chromeBinary.isBlank()) {
            options.setBinary(chromeBinary);
        }
        if (Boolean.parseBoolean(System.getProperty("headless", "false"))) {
            options.addArguments("--headless=new");
            options.addArguments("--no-sandbox");
            options.addArguments("--disable-dev-shm-usage");
            options.addArguments("--disable-gpu");
        }
        return options;
    }
}
