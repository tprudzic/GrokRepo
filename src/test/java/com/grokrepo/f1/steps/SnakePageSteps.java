package com.grokrepo.f1.steps;

import com.grokrepo.f1.Browser;
import com.grokrepo.f1.PageLogger;
import io.cucumber.java.en.Given;
import io.cucumber.java.en.Then;
import io.cucumber.java.en.When;
import org.junit.jupiter.api.Assertions;
import org.openqa.selenium.By;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Map;

public class SnakePageSteps {

    private static final String PAGE_URL = Browser.BASE_URL + "snake.html";
    private static final String AUTOPILOT_RESOURCE = "/snake/snake-autopilot.js";

    /**
     * How fast the game runs: 1 is the game's own speed, as a person plays it; 20 runs it twenty
     * times faster. Set with -Dsnake.speed=20.
     */
    private static final double SPEED = Double.parseDouble(System.getProperty("snake.speed", "1"));

    /** A safety stop, in real time, for a game that never ends. Set with -Dsnake.timeoutMinutes=. */
    private static final Duration TIMEOUT =
            Duration.ofMinutes(Long.getLong("snake.timeoutMinutes", 120L));

    private static final Duration POLL = Duration.ofSeconds(1);
    private static final Duration LOG_EVERY = Duration.ofSeconds(15);

    @Given("the Snake page is open")
    public void theSnakePageIsOpen() {
        Browser.driver().get(PAGE_URL);
        WebElement heading = visible(By.cssSelector("header.hero h1"));
        Assertions.assertEquals("Snake", heading.getText().trim());
        visible(By.id("start-btn"));
    }

    @When("the autopilot plays the game to the end")
    public void theAutopilotPlaysTheGameToTheEnd() {
        js().executeScript(autopilotScript());
        WebElement start = Browser.driver().findElement(By.id("start-btn"));
        js().executeScript("arguments[0].scrollIntoView({block: 'center', behavior: 'instant'});", start);
        start.click();
        js().executeScript("window.__snakeAutopilot.start(arguments[0]);", SPEED);
        PageLogger.info("Autopilot started on " + PAGE_URL + " at speed x" + SPEED);

        // The game plays itself in the page; the test only watches its progress.
        long started = System.nanoTime();
        long lastLog = started;
        Map<?, ?> status;
        while (true) {
            sleep(POLL);
            status = (Map<?, ?>) js().executeScript("return window.__snakeAutopilot.status();");
            Assertions.assertNull(status.get("error"), "The autopilot failed");
            if (Boolean.TRUE.equals(status.get("over"))) {
                break;
            }
            long now = System.nanoTime();
            Assertions.assertTrue(Duration.ofNanos(now - started).compareTo(TIMEOUT) < 0,
                    "The game did not end within " + TIMEOUT.toMinutes() + " minutes: " + describe(status));
            if (Duration.ofNanos(now - lastLog).compareTo(LOG_EVERY) >= 0) {
                PageLogger.info("Autopilot: " + describe(status));
                lastLog = now;
            }
        }
        Duration took = Duration.ofNanos(System.nanoTime() - started);
        PageLogger.info("Autopilot finished: " + describe(status) + ", in "
                + took.toMinutes() + " min " + took.toSecondsPart() + " s");
    }

    private static String describe(Map<?, ?> status) {
        return "score " + status.get("score") + ", snake length " + status.get("length")
                + ", " + status.get("moves") + " moves (" + status.get("shortcuts") + " shortcuts to the apple)";
    }

    private static void sleep(Duration duration) {
        try {
            Thread.sleep(duration.toMillis());
        } catch (InterruptedException exception) {
            Thread.currentThread().interrupt();
            throw new IllegalStateException("Interrupted while the autopilot played", exception);
        }
    }

    @Then("the snake has eaten all {int} apples")
    public void theSnakeHasEatenAllApples(int apples) {
        String expected = String.valueOf(apples * 10);
        WebElement overlay = visible(By.id("over-overlay"));
        Assertions.assertEquals(expected, Browser.driver().findElement(By.id("score")).getText().trim(), "Score");
        Assertions.assertEquals(expected, overlay.findElement(By.id("final-score")).getText().trim(), "Final score");
    }

    @Then("the snake fills all {int} cells of the board")
    public void theSnakeFillsAllCellsOfTheBoard(int cells) {
        long snakeCells = number(js().executeScript("return window.__snakeAutopilot.snakeCells();"));
        PageLogger.info("Snake covers " + snakeCells + " of " + cells + " board cells");
        Assertions.assertEquals(cells, snakeCells, "Board cells drawn as snake");
    }

    private static String autopilotScript() {
        try (InputStream in = SnakePageSteps.class.getResourceAsStream(AUTOPILOT_RESOURCE)) {
            if (in == null) {
                throw new IllegalStateException("Missing test resource " + AUTOPILOT_RESOURCE);
            }
            return new String(in.readAllBytes(), StandardCharsets.UTF_8);
        } catch (IOException exception) {
            throw new UncheckedIOException(exception);
        }
    }

    private static long number(Object value) {
        return ((Number) value).longValue();
    }

    private static JavascriptExecutor js() {
        return (JavascriptExecutor) Browser.driver();
    }

    private WebElement visible(By locator) {
        return new WebDriverWait(Browser.driver(), Duration.ofSeconds(20))
                .until(ExpectedConditions.visibilityOfElementLocated(locator));
    }
}
