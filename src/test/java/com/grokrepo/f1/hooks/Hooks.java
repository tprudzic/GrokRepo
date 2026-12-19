package com.grokrepo.f1.hooks;

import com.grokrepo.f1.Browser;
import com.grokrepo.f1.PageLogger;
import io.cucumber.java.After;
import io.cucumber.java.Before;
import io.cucumber.java.Scenario;
import org.openqa.selenium.OutputType;
import org.openqa.selenium.TakesScreenshot;
import org.openqa.selenium.WebDriver;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.file.Files;
import java.nio.file.Path;

public class Hooks {

    @Before
    public void startBrowser(Scenario scenario) {
        PageLogger.startScenario(scenario);
        Browser.start();
    }

    @After
    public void closeBrowser(Scenario scenario) {
        try {
            if (scenario.isFailed()) {
                captureFailureScreenshot(scenario);
            }
        } finally {
            Browser.quit();
            PageLogger.endScenario(scenario);
        }
    }

    private void captureFailureScreenshot(Scenario scenario) {
        WebDriver driver;
        try {
            driver = Browser.driver();
        } catch (IllegalStateException exception) {
            return;
        }
        if (!(driver instanceof TakesScreenshot)) {
            return;
        }
        byte[] png = ((TakesScreenshot) driver).getScreenshotAs(OutputType.BYTES);
        scenario.attach(png, "image/png", scenario.getName());
        Path directory = Path.of("target", "screenshots");
        try {
            Files.createDirectories(directory);
            Files.write(directory.resolve(fileName(scenario)), png);
        } catch (IOException exception) {
            throw new UncheckedIOException("Could not write failure screenshot", exception);
        }
    }

    private static String fileName(Scenario scenario) {
        String raw = scenario.getName() + "-" + scenario.getId();
        String safe = raw.replaceAll("[^A-Za-z0-9._-]+", "_");
        if (safe.length() > 120) {
            safe = safe.substring(0, 120);
        }
        return safe + ".png";
    }
}
