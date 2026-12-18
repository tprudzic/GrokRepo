package com.grokrepo.f1.steps;

import com.grokrepo.f1.Browser;
import io.cucumber.java.en.Given;
import io.cucumber.java.en.Then;
import org.junit.jupiter.api.Assertions;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;

import java.time.Duration;
import java.util.List;

public class F1PageSteps {

    @Given("the F1 2027 page is open")
    public void theF1PageIsOpen() {
        WebDriver driver = Browser.driver();
        driver.get(Browser.BASE_URL);
        await().until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector("h1 .mark")));
    }

    @Then("the page title contains {string}")
    public void thePageTitleContains(String expected) {
        await().until(ExpectedConditions.titleContains(expected));
        Assertions.assertTrue(
                Browser.driver().getTitle().contains(expected),
                "Page title was \"" + Browser.driver().getTitle() + "\"");
    }

    @Then("the 2027 race calendar is visible")
    public void theRaceCalendarIsVisible() {
        visible(By.id("calendar"));
        visible(By.cssSelector("#calendar table"));
    }

    @Then("the race calendar contains at least {int} race entries")
    public void theRaceCalendarContainsAtLeast(int minimum) {
        By rows = By.cssSelector("#calendar table tbody tr");
        await().until(ExpectedConditions.numberOfElementsToBeMoreThan(rows, minimum - 1));
        int count = Browser.driver().findElements(rows).size();
        Assertions.assertTrue(
                count >= minimum,
                "Expected at least " + minimum + " race entries in #calendar, found " + count);
    }

    @Then("the driver standings table is visible")
    public void theDriverStandingsTableIsVisible() {
        visible(By.id("drivers"));
        visible(By.cssSelector("#drivers table"));
    }

    @Then("the driver standings show {string} in 1st position")
    public void theDriverStandingsShowInFirstPosition(String driverName) {
        assertFirstPlace(By.cssSelector("#drivers table"), "td.driver", driverName);
    }

    @Then("the constructor standings table is visible")
    public void theConstructorStandingsTableIsVisible() {
        visible(By.id("constructors"));
        visible(By.cssSelector("#constructors table"));
    }

    @Then("the constructor standings show {string} in 1st position")
    public void theConstructorStandingsShowInFirstPosition(String teamName) {
        // index.html puts the constructor name in td.driver, the same class used for driver names.
        assertFirstPlace(By.cssSelector("#constructors table"), "td.driver", teamName);
    }

    @Then("the live countdown timer to the Bahrain Grand Prix is visible")
    public void theBahrainCountdownIsVisible() {
        WebElement countdown = visible(By.id("countdown"));
        WebElement title = countdown.findElement(By.id("countdown-title"));
        Assertions.assertTrue(title.isDisplayed(), "Bahrain Grand Prix title is not visible");
        Assertions.assertEquals("Bahrain Grand Prix", title.getText().trim());

        WebElement timer = countdown.findElement(By.cssSelector("div.countdown-grid[role='timer']"));
        Assertions.assertTrue(timer.isDisplayed(), "Bahrain countdown timer is not visible");
        String label = timer.getDomAttribute("aria-label");
        Assertions.assertNotNull(label, "Countdown timer is missing its aria-label");
        Assertions.assertTrue(
                label.contains("Bahrain Grand Prix"),
                "Countdown timer aria-label was \"" + label + "\"");

        for (String id : List.of("cd-days", "cd-hours", "cd-minutes", "cd-seconds")) {
            WebElement unit = countdown.findElement(By.id(id));
            Assertions.assertTrue(unit.isDisplayed(), "#" + id + " is not visible");
        }
    }

    private void assertFirstPlace(By tableLocator, String nameCellSelector, String expectedName) {
        WebElement table = visible(tableLocator);
        WebElement firstRow = table.findElement(By.cssSelector("tbody > tr:first-child"));
        String position = firstRow.findElement(By.cssSelector("td.pos")).getText().trim();
        String name = firstRow.findElement(By.cssSelector(nameCellSelector)).getText().trim();
        Assertions.assertEquals("1", position, "First position cell in " + tableLocator);
        Assertions.assertEquals(expectedName, name, "Name in 1st position in " + tableLocator);
    }

    private WebElement visible(By locator) {
        return await().until(ExpectedConditions.visibilityOfElementLocated(locator));
    }

    private WebDriverWait await() {
        return new WebDriverWait(Browser.driver(), Duration.ofSeconds(20));
    }
}
