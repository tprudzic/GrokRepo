Feature: Snake game
  Checks against the live page https://tprudzic.github.io/GrokRepo/snake.html.

  # The autopilot steers with the arrow keys: it heads for each apple while that is safe, and once
  # the snake covers half the board it follows a route through every cell until the board is full.
  # It plays at the game's own speed, as a person would: a full game takes about 25 minutes.
  # Run it faster with -Dsnake.speed=20 (about 1.5 minutes).
  Scenario: The autopilot plays until the snake fills the whole board
    Given the Snake page is open
    When the autopilot plays the game to the end
    Then the snake has eaten all 397 apples
    And the snake fills all 400 cells of the board
