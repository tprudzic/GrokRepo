(function (global) {
  var KEY = "logopedia_clinic_state_v1";
  var DEFAULT_PIN = "2026";
  var listeners = [];
  var memory = null;

  var SEED_TIMES = {
    "2026-12-21": ["10:00", "12:00", "16:00"],
    "2026-12-22": ["09:00", "11:30", "15:00"],
    "2026-12-23": ["10:30", "14:00", "17:30"],
    "2026-12-28": ["09:00", "11:00", "16:30"],
    "2026-12-29": ["10:00", "13:00"],
    "2026-12-30": ["09:30", "15:30"],
    "2027-01-04": ["09:00", "11:30", "16:00"],
    "2027-01-05": ["10:00", "12:30", "15:00"],
    "2027-01-07": ["09:30", "14:00"],
    "2027-01-08": ["10:00", "13:30", "17:00"],
    "2027-01-12": ["09:00", "11:00", "16:30"],
    "2027-01-13": ["10:30", "15:00"],
    "2027-01-14": ["09:00", "12:00", "17:30"],
    "2027-01-15": ["11:00", "14:30"],
    "2027-01-19": ["09:30", "12:30", "16:00"],
    "2027-01-20": ["10:00", "15:30"],
    "2027-01-21": ["09:00", "11:30", "17:00"],
    "2027-01-22": ["10:30", "13:00"],
    "2027-01-26": ["09:00", "12:00", "16:00"],
    "2027-01-27": ["10:00", "14:30"],
    "2027-01-28": ["09:30", "11:30", "15:00"]
  };

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function uid(prefix) {
    return prefix + "-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function slotId(date, time) {
    return "slot-" + date.replace(/-/g, "") + "-" + time.replace(":", "");
  }

  function makeSlot(date, time, extra) {
    var slot = {
      id: slotId(date, time),
      date: date,
      time: time,
      label: date + " " + time,
      status: "available",
      service: "",
      clientName: "",
      clientContact: "",
      notes: ""
    };
    if (extra) {
      Object.keys(extra).forEach(function (key) {
        slot[key] = extra[key];
      });
    }
    return slot;
  }

  function seedState() {
    var slots = [];
    Object.keys(SEED_TIMES).sort().forEach(function (date) {
      SEED_TIMES[date].forEach(function (time) {
        slots.push(makeSlot(date, time));
      });
    });

    var confirmed = slots.filter(function (slot) {
      return slot.date === "2026-12-22" && slot.time === "11:30";
    })[0];
    confirmed.status = "confirmed";
    confirmed.clientName = "Katarzyna Nowak";
    confirmed.clientContact = "+48 600 111 222";
    confirmed.service = "Terapia wad wymowy";
    confirmed.notes = "Kontynuacja terapii seplenienia.";

    var pending = slots.filter(function (slot) {
      return slot.date === "2026-12-28" && slot.time === "16:30";
    })[0];
    pending.status = "pending";
    pending.clientName = "Marek Wiśniewski";
    pending.clientContact = "marek.wisniewski@example.com";
    pending.service = "Terapia miofunkcjonalna";
    pending.notes = "Prośba o termin przed wizytą ortodontyczną.";

    var secondConfirmed = slots.filter(function (slot) {
      return slot.date === "2027-01-08" && slot.time === "13:30";
    })[0];
    secondConfirmed.status = "confirmed";
    secondConfirmed.clientName = "Helena Zielińska";
    secondConfirmed.clientContact = "+48 601 222 333";
    secondConfirmed.service = "Rehabilitacja neurologopedyczna";
    secondConfirmed.notes = "Spotkanie kontrolne po udarze.";

    return {
      version: 1,
      pin: DEFAULT_PIN,
      slots: slots,
      reservations: [
        {
          id: "res-demo-pending",
          slotId: pending.id,
          date: pending.date,
          time: pending.time,
          preferred: "poniedziałek, 28 grudnia 2026, godz. 16:30",
          name: "Marek Wiśniewski",
          contact: "marek.wisniewski@example.com",
          service: "Terapia miofunkcjonalna",
          message: "Prośba o termin przed wizytą ortodontyczną.",
          status: "pending",
          createdAt: "2026-12-16T10:15:00.000Z"
        },
        {
          id: "res-demo-accepted",
          slotId: confirmed.id,
          date: confirmed.date,
          time: confirmed.time,
          preferred: "wtorek, 22 grudnia 2026, godz. 11:30",
          name: "Katarzyna Nowak",
          contact: "+48 600 111 222",
          service: "Terapia wad wymowy",
          message: "Kontynuacja terapii seplenienia.",
          status: "accepted",
          createdAt: "2026-12-12T09:00:00.000Z"
        }
      ]
    };
  }

  function validState(state) {
    return state && Array.isArray(state.slots) && Array.isArray(state.reservations);
  }

  function readStorage() {
    try {
      var raw = global.localStorage.getItem(KEY);
      if (!raw) return null;
      var parsed = JSON.parse(raw);
      return validState(parsed) ? parsed : null;
    } catch (error) {
      return null;
    }
  }

  function writeStorage(state) {
    memory = state;
    global.localStorage.setItem(KEY, JSON.stringify(state));
    notify();
  }

  function load() {
    var stored = readStorage();
    if (!stored) {
      stored = seedState();
      memory = stored;
      global.localStorage.setItem(KEY, JSON.stringify(stored));
      return stored;
    }
    if (!stored.pin) stored.pin = DEFAULT_PIN;
    memory = stored;
    return stored;
  }

  function current() {
    if (!memory) load();
    return memory;
  }

  function notify() {
    listeners.forEach(function (listener) {
      listener(clone(current()));
    });
  }

  function findSlot(state, id) {
    return state.slots.filter(function (slot) { return slot.id === id; })[0] || null;
  }

  function findReservation(state, id) {
    return state.reservations.filter(function (item) { return item.id === id; })[0] || null;
  }

  function sortSlots(slots) {
    return slots.slice().sort(function (a, b) {
      return (a.date + a.time).localeCompare(b.date + b.time);
    });
  }

  function getState() {
    return clone(current());
  }

  function addReservation(input) {
    var state = clone(current());
    var slot = input.slotId ? findSlot(state, input.slotId) : null;
    if (input.slotId && !slot) throw new Error("Wybrany termin już nie istnieje.");
    if (slot && slot.status !== "available") throw new Error("Ten termin nie jest już wolny.");

    var reservation = {
      id: uid("res"),
      slotId: slot ? slot.id : "",
      date: slot ? slot.date : (input.date || ""),
      time: slot ? slot.time : (input.time || ""),
      preferred: input.preferred || "",
      name: input.name || "",
      contact: input.contact || "",
      service: input.service || "",
      message: input.message || "",
      status: "pending",
      createdAt: new Date().toISOString()
    };

    if (slot) {
      slot.status = "pending";
      slot.clientName = reservation.name;
      slot.clientContact = reservation.contact;
      slot.service = reservation.service;
      slot.notes = reservation.message;
    }

    state.reservations.unshift(reservation);
    writeStorage(state);
    return clone(reservation);
  }

  function acceptReservation(id) {
    var state = clone(current());
    var reservation = findReservation(state, id);
    if (!reservation) throw new Error("Nie znaleziono rezerwacji.");
    reservation.status = "accepted";

    var slot = reservation.slotId ? findSlot(state, reservation.slotId) : null;
    if (!slot && reservation.date && reservation.time) {
      slot = state.slots.filter(function (item) {
        return item.date === reservation.date && item.time === reservation.time;
      })[0] || null;
    }
    if (!slot && reservation.date && reservation.time) {
      slot = makeSlot(reservation.date, reservation.time);
      state.slots.push(slot);
      reservation.slotId = slot.id;
    }
    if (slot) {
      slot.status = "confirmed";
      slot.clientName = reservation.name;
      slot.clientContact = reservation.contact;
      slot.service = reservation.service;
      slot.notes = reservation.message;
      reservation.slotId = slot.id;
      reservation.date = slot.date;
      reservation.time = slot.time;
    }

    writeStorage(state);
    return clone(reservation);
  }

  function deleteReservation(id) {
    var state = clone(current());
    var reservation = findReservation(state, id);
    if (!reservation) throw new Error("Nie znaleziono rezerwacji.");
    if (reservation.slotId) {
      var slot = findSlot(state, reservation.slotId);
      if (slot) {
        slot.status = "available";
        slot.clientName = "";
        slot.clientContact = "";
        slot.service = "";
        slot.notes = "";
      }
    }
    state.reservations = state.reservations.filter(function (item) { return item.id !== id; });
    writeStorage(state);
  }

  function addSlot(input) {
    var state = clone(current());
    var date = (input.date || "").trim();
    var time = (input.time || "").trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error("Podaj datę w formacie RRRR-MM-DD.");
    if (!/^\d{2}:\d{2}$/.test(time)) throw new Error("Podaj godzinę w formacie GG:MM.");
    var exists = state.slots.some(function (slot) {
      return slot.date === date && slot.time === time;
    });
    if (exists) throw new Error("Ten termin już jest w kalendarzu.");

    var status = input.status === "confirmed" ? "confirmed" : "available";
    var slot = makeSlot(date, time, {
      id: uid("slot"),
      status: status,
      clientName: input.clientName || "",
      clientContact: input.clientContact || "",
      service: input.service || "",
      notes: input.notes || ""
    });
    state.slots.push(slot);
    state.slots = sortSlots(state.slots);
    writeStorage(state);
    return clone(slot);
  }

  function deleteSlot(id) {
    var state = clone(current());
    var slot = findSlot(state, id);
    if (!slot) throw new Error("Nie znaleziono terminu.");
    state.slots = state.slots.filter(function (item) { return item.id !== id; });
    state.reservations.forEach(function (reservation) {
      if (reservation.slotId === id) reservation.slotId = "";
    });
    writeStorage(state);
  }

  function exportJson() {
    return JSON.stringify(current(), null, 2);
  }

  function importJson(text) {
    var parsed = JSON.parse(text);
    if (!validState(parsed)) throw new Error("Plik nie zawiera poprawnych danych gabinetu.");
    parsed.version = 1;
    parsed.pin = parsed.pin || DEFAULT_PIN;
    parsed.slots = sortSlots(parsed.slots);
    writeStorage(parsed);
    return clone(parsed);
  }

  function resetDemoData() {
    var pin = current().pin || DEFAULT_PIN;
    var state = seedState();
    state.pin = pin;
    writeStorage(state);
    return clone(state);
  }

  function getPin() {
    return current().pin || DEFAULT_PIN;
  }

  function setPin(newPin) {
    var pin = String(newPin || "").trim();
    if (pin.length < 4) throw new Error("PIN musi mieć co najmniej 4 znaki.");
    var state = clone(current());
    state.pin = pin;
    writeStorage(state);
  }

  function subscribe(listener) {
    listeners.push(listener);
    return function () {
      listeners = listeners.filter(function (item) { return item !== listener; });
    };
  }

  global.addEventListener("storage", function (event) {
    if (event.key !== KEY) return;
    memory = null;
    load();
    notify();
  });

  load();

  global.LogopediaStore = {
    KEY: KEY,
    DEFAULT_PIN: DEFAULT_PIN,
    getState: getState,
    addReservation: addReservation,
    acceptReservation: acceptReservation,
    deleteReservation: deleteReservation,
    addSlot: addSlot,
    deleteSlot: deleteSlot,
    exportJson: exportJson,
    importJson: importJson,
    resetDemoData: resetDemoData,
    getPin: getPin,
    setPin: setPin,
    subscribe: subscribe
  };
})(window);
