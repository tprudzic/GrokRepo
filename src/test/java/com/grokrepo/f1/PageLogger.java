package com.grokrepo.f1;

import io.cucumber.java.Scenario;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.support.events.WebDriverListener;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.Duration;

/**
 * Logs which page (title and address) the browser is on whenever a test opens a page
 * or a click takes it to another one. Each entry goes to the console and, while a scenario
 * runs, to that scenario in the Cucumber and Allure reports.
 */
public final class PageLogger implements WebDriverListener {

    private static final Logger LOG = LoggerFactory.getLogger(PageLogger.class);

    private static final ThreadLocal<Scenario> SCENARIO = new ThreadLocal<>();

    private String lastPage;

    public static void startScenario(Scenario scenario) {
        SCENARIO.set(scenario);
        info("Scenario: " + scenario.getName() + " (" + scenario.getUri() + ":" + scenario.getLine() + ")");
    }

    public static void endScenario(Scenario scenario) {
        info("Scenario " + scenario.getStatus() + ": " + scenario.getName());
        SCENARIO.remove();
    }

    @Override
    public void afterGet(WebDriver driver, String url) {
        logPage(driver);
    }

    @Override
    public void afterClick(WebElement element) {
        // The listener does not get the driver here, so it uses the one the test runs on.
        WebDriver driver = Browser.driver();
        if (!withoutFragment(driver.getCurrentUrl()).equals(lastPage)) {
            logPage(driver);
        }
    }

    @Override
    public void afterBack(WebDriver.Navigation navigation) {
        logPage(Browser.driver());
    }

    @Override
    public void afterForward(WebDriver.Navigation navigation) {
        logPage(Browser.driver());
    }

    @Override
    public void afterRefresh(WebDriver.Navigation navigation) {
        logPage(Browser.driver());
    }

    private void logPage(WebDriver driver) {
        waitForLoad(driver);
        String url = driver.getCurrentUrl();
        lastPage = withoutFragment(url);
        info("Testing page \"" + driver.getTitle() + "\" at " + url);
    }

    private static void waitForLoad(WebDriver driver) {
        try {
            new WebDriverWait(driver, Duration.ofSeconds(10)).until(d ->
                    "complete".equals(((JavascriptExecutor) d).executeScript("return document.readyState")));
        } catch (RuntimeException exception) {
            // Logging must never fail a test; the title is then logged as it is.
        }
    }

    private static String withoutFragment(String url) {
        int hash = url == null ? -1 : url.indexOf('#');
        return hash < 0 ? url : url.substring(0, hash);
    }

    /** Logs to the console and, while a scenario runs, to that scenario in the reports. */
    public static void info(String message) {
        LOG.info(message);
        Scenario scenario = SCENARIO.get();
        if (scenario != null) {
            scenario.log(message);
        }
    }
}
