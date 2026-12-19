package com.grokrepo.f1.steps;

import com.grokrepo.f1.Browser;
import io.cucumber.java.en.Given;
import io.cucumber.java.en.Then;
import io.cucumber.java.en.When;
import org.junit.jupiter.api.Assertions;
import org.openqa.selenium.By;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.Select;
import org.openqa.selenium.support.ui.WebDriverWait;

import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

public class LogopediaPageSteps {

    private static final String PAGE_URL = Browser.BASE_URL + "logopedia.html";

    /** Form field names used in the feature file mapped to the element ids on the page. */
    private static final Map<String, String> FIELD_IDS = Map.of(
            "imie", "imie",
            "kontakt", "kontakt-field",
            "termin", "termin",
            "wiadomosc", "wiadomosc");

    private static final List<String> MONTH_BUTTON_IDS = List.of("month-dec", "month-jan");

    private String chosenDay;
    private String chosenTime;

    @Given("the Logopedia page is open")
    public void theLogopediaPageIsOpen() {
        Browser.driver().get(PAGE_URL);
        theLogopediaPageIsShown();
    }

    @When("I click the Logopedia button")
    public void iClickTheLogopediaButton() {
        click(visible(By.cssSelector("a.logopedia-btn")));
    }

    @Then("the Logopedia page is shown")
    public void theLogopediaPageIsShown() {
        await().until(ExpectedConditions.urlContains("logopedia.html"));
        WebElement heading = visible(By.cssSelector("section.hero h1"));
        Assertions.assertEquals("Gabinet Logopedyczny", heading.getText().trim());
        // The calendar is rendered by script; wait for it so later steps see a ready page.
        await().until(ExpectedConditions.presenceOfElementLocated(By.cssSelector("#days button.day")));
    }

    @Then("the section menu links to these sections:")
    public void theSectionMenuLinksToTheseSections(Map<String, String> sections) {
        WebElement menu = visible(By.cssSelector("nav.menu"));
        for (Map.Entry<String, String> section : sections.entrySet()) {
            WebElement link = menu.findElement(By.linkText(section.getKey()));
            Assertions.assertEquals("#" + section.getValue(), link.getDomAttribute("href"),
                    "Menu link \"" + section.getKey() + "\"");
            Assertions.assertFalse(
                    Browser.driver().findElements(By.id(section.getValue())).isEmpty(),
                    "Section #" + section.getValue() + " does not exist");
        }
    }

    @Then("the price list shows these prices:")
    public void thePriceListShowsThesePrices(Map<String, String> expected) {
        visible(By.cssSelector("#cennik .prices"));
        Map<String, String> actual = Browser.driver().findElements(By.cssSelector("#cennik article.price")).stream()
                .collect(Collectors.toMap(
                        price -> price.findElement(By.tagName("h3")).getText().trim(),
                        price -> price.findElement(By.cssSelector(".amount")).getText().trim()));
        Assertions.assertEquals(expected, actual, "Price list in #cennik");
    }

    @Then("the price {string} is marked as {string}")
    public void thePriceIsMarkedAs(String service, String flag) {
        WebElement price = priceCard(service);
        Assertions.assertTrue(price.getDomAttribute("class").contains("is-featured"),
                "\"" + service + "\" is not the featured price");
        // CSS shows the flag in capitals (text-transform), so compare the text as written in the page.
        Assertions.assertEquals(flag, price.findElement(By.cssSelector(".flag")).getDomProperty("textContent").trim());
    }

    @When("I switch the calendar to {string}")
    public void iSwitchTheCalendarTo(String month) {
        WebElement button = Browser.driver().findElement(
                By.xpath("//div[contains(@class,'month-switch')]/button[normalize-space()='" + month + "']"));
        click(button);
    }

    @Then("the calendar shows {string}")
    public void theCalendarShows(String month) {
        await().until(ExpectedConditions.textToBe(By.id("month-label"), month));
        WebElement pressed = Browser.driver().findElement(
                By.cssSelector(".month-switch button[aria-pressed='true']"));
        Assertions.assertEquals(month, pressed.getText().trim(), "Pressed month button");
    }

    @Then("the calendar has days with appointment slots")
    public void theCalendarHasDaysWithAppointmentSlots() {
        List<WebElement> days = Browser.driver().findElements(By.cssSelector("#days button.day.has-slots"));
        Assertions.assertFalse(days.isEmpty(), "No day in the calendar has appointment slots");
    }

    @When("I fill in the contact form with:")
    public void iFillInTheContactFormWith(Map<String, String> values) {
        for (Map.Entry<String, String> value : values.entrySet()) {
            String id = FIELD_IDS.get(value.getKey());
            Assertions.assertNotNull(id, "Unknown form field \"" + value.getKey() + "\"");
            WebElement field = Browser.driver().findElement(By.id(id));
            field.clear();
            field.sendKeys(value.getValue());
        }
    }

    @When("I choose the service {string}")
    public void iChooseTheService(String service) {
        new Select(Browser.driver().findElement(By.id("usluga"))).selectByVisibleText(service);
    }

    @When("I submit the contact form")
    public void iSubmitTheContactForm() {
        click(Browser.driver().findElement(By.cssSelector("#contact-form button[type='submit']")));
    }

    @Then("the contact form shows these errors:")
    public void theContactFormShowsTheseErrors(Map<String, String> errors) {
        errors.forEach((errorId, message) -> theContactFormShowsTheError(message, errorId));
    }

    @Then("the contact form shows the error {string} under {string}")
    public void theContactFormShowsTheError(String message, String errorId) {
        WebElement error = visible(By.id(errorId));
        Assertions.assertEquals(message, error.getText().trim(), "Error in #" + errorId);
    }

    @Then("no booking confirmation is shown")
    public void noBookingConfirmationIsShown() {
        Assertions.assertFalse(Browser.driver().findElement(By.id("confirm")).isDisplayed(),
                "A booking confirmation is visible");
    }

    @When("I pick the first free slot in the calendar")
    public void iPickTheFirstFreeSlotInTheCalendar() {
        WebDriver driver = Browser.driver();
        for (String monthButtonId : MONTH_BUTTON_IDS) {
            click(driver.findElement(By.id(monthButtonId)));
            List<String> bookableDays = driver.findElements(
                            By.cssSelector("#days button.day.has-slots[aria-label$='są wolne godziny']"))
                    .stream()
                    .map(day -> day.getText().trim())
                    .collect(Collectors.toList());
            for (String day : bookableDays) {
                // Each click re-renders the calendar, so the day and its slots are looked up again.
                click(driver.findElement(By.xpath("//div[@id='days']/button[normalize-space()='" + day + "']")));
                List<WebElement> freeSlots = driver.findElements(By.cssSelector("#slots button.slot:not([disabled])"));
                if (!freeSlots.isEmpty()) {
                    chosenDay = day;
                    chosenTime = freeSlots.get(0).getText().trim();
                    click(freeSlots.get(0));
                    return;
                }
            }
        }
        Assertions.fail("No free appointment slot left in December 2026 or January 2027");
    }

    @Then("the preferred date field is filled with the chosen slot")
    public void thePreferredDateFieldIsFilledWithTheChosenSlot() {
        String termin = Browser.driver().findElement(By.id("termin")).getDomProperty("value");
        Assertions.assertNotNull(termin);
        Assertions.assertTrue(termin.contains(", " + chosenDay + " ") && termin.endsWith("godz. " + chosenTime),
                "Preferred date was \"" + termin + "\" for day " + chosenDay + " at " + chosenTime);
        Assertions.assertFalse(Browser.driver().findElement(By.id("slot-id")).getDomProperty("value").isBlank(),
                "The hidden slot id was not set");
    }

    @Then("a booking confirmation for {string} is shown")
    public void aBookingConfirmationIsShown(String name) {
        WebElement confirm = visible(By.id("confirm"));
        String text = confirm.getText();
        Assertions.assertTrue(text.startsWith("Dziękujemy, " + name + "."), "Confirmation was \"" + text + "\"");
        Assertions.assertTrue(text.contains("oczekuje na potwierdzenie"), "Confirmation was \"" + text + "\"");
        Assertions.assertTrue(text.contains("godz. " + chosenTime), "Confirmation was \"" + text + "\"");
    }

    @Then("the booked slot is marked as waiting for confirmation")
    public void theBookedSlotIsMarkedAsWaitingForConfirmation() {
        By booked = By.xpath("//div[@id='slots']/button[starts-with(normalize-space(), '" + chosenTime + " ')]");
        WebElement slot = visible(booked);
        Assertions.assertFalse(slot.isEnabled(), "The booked slot can still be clicked");
        Assertions.assertEquals(chosenTime + " · Oczekuje na potwierdzenie", slot.getText().trim());
    }

    @When("I click the back link to F1 2027")
    public void iClickTheBackLinkToF1() {
        click(visible(By.cssSelector("a.back")));
        await().until(ExpectedConditions.not(ExpectedConditions.urlContains("logopedia.html")));
        visible(By.cssSelector("h1 .mark"));
    }

    private WebElement priceCard(String service) {
        return Browser.driver().findElement(By.xpath(
                "//section[@id='cennik']//article[contains(@class,'price')][h3[normalize-space()='" + service + "']]"));
    }

    /**
     * Scrolls the element to the middle of the window first, so the sticky header cannot cover it.
     * The page uses smooth scrolling; the scroll must be instant, or the click lands mid-animation.
     */
    private void click(WebElement element) {
        ((JavascriptExecutor) Browser.driver()).executeScript(
                "arguments[0].scrollIntoView({block: 'center', behavior: 'instant'});", element);
        await().until(ExpectedConditions.elementToBeClickable(element)).click();
    }

    private WebElement visible(By locator) {
        return await().until(ExpectedConditions.visibilityOfElementLocated(locator));
    }

    private WebDriverWait await() {
        return new WebDriverWait(Browser.driver(), Duration.ofSeconds(20));
    }
}
