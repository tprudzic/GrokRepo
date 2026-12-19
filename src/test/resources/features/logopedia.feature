Feature: Logopedia page
  Checks against the live page https://tprudzic.github.io/GrokRepo/logopedia.html.

  Scenario: The Logopedia button on the F1 page opens the Logopedia page
    Given the F1 2027 page is open
    When I click the Logopedia button
    Then the Logopedia page is shown
    And the page title contains "Gabinet Logopedyczny"

  Scenario: The section menu links to every section of the page
    Given the Logopedia page is open
    Then the section menu links to these sections:
      | O logopedii | o-logopedii |
      | Usługi      | uslugi      |
      | Cennik      | cennik      |
      | Terminy     | terminy     |
      | Opinie      | opinie      |
      | Kontakt     | kontakt     |

  Scenario: The price list shows all services with their prices
    Given the Logopedia page is open
    Then the price list shows these prices:
      | Pierwsza wizyta diagnostyczna                | 240 zł |
      | Terapia logopedyczna                         | 180 zł |
      | Rehabilitacja logopedyczna / miofunkcjonalna | 190 zł |
      | Pakiet 5 spotkań terapeutycznych             | 750 zł |
      | Pisemna opinia logopedyczna                  | 130 zł |
    And the price "Pakiet 5 spotkań terapeutycznych" is marked as "Bestseller"

  Scenario: The calendar switches between December and January
    Given the Logopedia page is open
    Then the calendar shows "Grudzień 2026"
    When I switch the calendar to "Styczeń 2027"
    Then the calendar shows "Styczeń 2027"
    And the calendar has days with appointment slots
    When I switch the calendar to "Grudzień 2026"
    Then the calendar shows "Grudzień 2026"

  Scenario: An empty contact form shows an error for every required field
    Given the Logopedia page is open
    When I submit the contact form
    Then the contact form shows these errors:
      | err-imie       | Podaj imię i nazwisko.                            |
      | err-kontakt    | Podaj poprawny e-mail albo numer telefonu.        |
      | err-termin     | Wybierz godzinę w kalendarzu albo wpisz termin.   |
      | err-wiadomosc  | Wiadomość powinna mieć co najmniej 12 znaków.     |
    And no booking confirmation is shown

  Scenario: An invalid e-mail is rejected
    Given the Logopedia page is open
    When I fill in the contact form with:
      | imie       | Jan Testowy                    |
      | kontakt    | to-nie-jest-email              |
      | termin     | poniedziałek rano              |
      | wiadomosc  | Proszę o kontakt w sprawie wizyty. |
    And I submit the contact form
    Then the contact form shows the error "Podaj poprawny e-mail albo numer telefonu." under "err-kontakt"
    And no booking confirmation is shown

  Scenario: Booking a free slot from the calendar
    Given the Logopedia page is open
    When I pick the first free slot in the calendar
    Then the preferred date field is filled with the chosen slot
    When I fill in the contact form with:
      | imie       | Jan Testowy                         |
      | kontakt    | jan.testowy@example.com             |
      | wiadomosc  | Proszę o pierwszą wizytę dla syna.  |
    And I choose the service "Diagnoza logopedyczna"
    And I submit the contact form
    Then a booking confirmation for "Jan Testowy" is shown
    And the booked slot is marked as waiting for confirmation

  Scenario: The back link returns to the F1 2027 page
    Given the Logopedia page is open
    When I click the back link to F1 2027
    Then the page title contains "F1 2027"
