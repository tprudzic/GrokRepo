Feature: F1 2027 GitHub Pages site
  Checks against the live site https://tprudzic.github.io/GrokRepo/.

  Background:
    Given the F1 2027 page is open

  Scenario: Page title contains F1 2027
    Then the page title contains "F1 2027"

  Scenario: The 2027 race calendar lists at least 20 races
    Then the 2027 race calendar is visible
    And the race calendar contains at least 20 race entries

  Scenario: Kimi Antonelli leads the driver standings
    Then the driver standings table is visible
    And the driver standings show "Kimi Antonelli" in 1st position

  Scenario: Mercedes leads the constructor standings
    Then the constructor standings table is visible
    And the constructor standings show "Mercedes" in 1st position

  Scenario: Bahrain Grand Prix countdown timer is visible
    Then the live countdown timer to the Bahrain Grand Prix is visible
