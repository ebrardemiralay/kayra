const TARGET_SCORE = 1500;
const PLAYER_SPEED = 300;
const STAR_POINTS = 5;
const TOFAS_POINTS = 50;
const POWER_POINTS = 15;
const PORSCHE_POINTS = 100;
const MCQUEEN_POINTS = 100;
const NORMAL_CAR_PENALTY = 10;
const POLICE_PENALTY = 100;
const MOTOR_PENALTY = 50;

let score = 0;
let tofasCount = 0;
let gameRunning = false;
let gamePaused = false;

let playerX = 0;
let playerY = 0;
let keys = {};

let objectInterval;
let animationFrame;
let messageTimeout;

let tofasNoteShown = false;
let porscheNoteShown = false;
let motorNoteShown = false;
let mcqueenNoteShown = false;
let car1NoteShown = false;
let car2NoteShown = false;
let car3NoteShown = false;

const startScreen = document.getElementById("startScreen");
const gameScreen = document.getElementById("gameScreen");
const startButton = document.getElementById("startButton");
const restartButton = document.getElementById("restartButton");

const scoreElement = document.getElementById("score");
const goalElement = document.getElementById("goal");
const tofasCountElement = document.getElementById("tofasCount");

const gameArea = document.getElementById("gameArea");
const player = document.getElementById("player");
const objects = document.getElementById("objects");
const gameMessage = document.getElementById("gameMessage");

const noteScreen = document.getElementById("noteScreen");
const noteTitle = document.getElementById("noteTitle");
const noteText = document.getElementById("noteText");
const continueButton = document.getElementById("continueButton");

const endScreen = document.getElementById("endScreen");
const finalScore = document.getElementById("finalScore");
const finalCar = document.getElementById("finalCar");

const choiceScreen = document.getElementById("choiceScreen");
const choiceQuestion = document.getElementById("choiceQuestion");
const choiceButtonA = document.getElementById("choiceButtonA");
const choiceButtonB = document.getElementById("choiceButtonB");
const choiceResult = document.getElementById("choiceResult");
const choiceContinueButton = document.getElementById("choiceContinueButton");

const choiceQuestions = [
    {
  
        id: "marriage",
        question: "??? sec birini ???",
        a: "benimle (YANİ EBRARLA) evlenmek mi??",
        b: "ehliyetine sonsuza kadar el konulmasi mi?? 🥰",
        pointsA: 100,
        pointsB: -500,
        resultA: "gelecegin hakkinda cok dogru bir karar verdin tebrik ediyorm seni. dugun icin isteklerimi sonra konusacagiz.. +100 puan",
        resultB: "yine yeniden her zamanki gibi yanlis karar vermekte ustune yok ya. öl ya. CEZA OLARAK -500 PUAN YEDİN. MAL. "
    },
    {
        id: "team",
        question: "HANGİ TAKIMLISIN??",
        a: "fenerbahceliyim tabii ki bu da soru mu ya",
        b: "galatasaray",
        pointsA: 50,
        pointsB: 0,
        forceA: true,
        resultA: "ARTIK FENERBAHCELİSİN YESSSSS GEL DE İNKAR ET BAKALİM KENDİ RİZANLA İSARETLEDİN. 😛😛😛",
        resultB: "??? TUH sistem cokmus ya bu secenek isaretlenmiyor.. baksana allahin isine ☹️ 1. secenegi isaretlemezsen oyuna devam edemeyecekmissin.. "
    }
];

let currentChoiceQuestion = null;
let askedChoiceQuestions = new Set();

const soundToggle = document.getElementById("soundToggle");

const gameAudio = (function() {
    let context = null;
    let enabled = true;

    function getContext() {
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) return null;
        if (!context) context = new AudioContextClass();
        if (context.state === "suspended") context.resume();
        return context;
    }

    function tone(frequency, duration, type, volume, delay, endFrequency) {
        if (!enabled) return;
        const audio = getContext();
        if (!audio) return;
        const start = audio.currentTime + (delay || 0);
        const oscillator = audio.createOscillator();
        const gain = audio.createGain();
        oscillator.type = type || "square";
        oscillator.frequency.setValueAtTime(frequency, start);
        if (endFrequency) {
            oscillator.frequency.exponentialRampToValueAtTime(endFrequency, start + duration);
        }
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(volume || 0.055, start + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
        oscillator.connect(gain);
        gain.connect(audio.destination);
        oscillator.start(start);
        oscillator.stop(start + duration + 0.02);
    }

    function positive(points, kind) {
        const base = kind === "star" ? 720 : kind === "tofas" ? 520 : 600;
        const count = points >= 100 ? 4 : points >= 25 ? 3 : 2;
        for (let i = 0; i < count; i++) {
            tone(base * (1 + i * 0.25), 0.11 + i * 0.015, "square", 0.045, i * 0.065);
        }
        if (points >= 100) {
            tone(base * 2, 0.24, "triangle", 0.035, 0.24);
        }
    }

    function penalty(points) {
        const severity = points >= 100 ? 1 : points >= 50 ? 0.75 : 0.55;
        tone(260 * severity, 0.22, "sawtooth", 0.055, 0, 95 * severity);
        tone(150 * severity, 0.2, "square", 0.035, 0.12, 70 * severity);
    }

    function police() {
        tone(520, 0.18, "square", 0.045, 0, 760);
        tone(760, 0.18, "square", 0.045, 0.18, 520);
        tone(520, 0.18, "square", 0.04, 0.36, 760);
    }

    function wrongChoice() {
        tone(240, 0.18, "square", 0.05, 0, 150);
        tone(120, 0.28, "sawtooth", 0.04, 0.16, 75);
    }

    function victory() {
        [523, 659, 784, 1047, 784, 1047].forEach(function(note, index) {
            tone(note, index === 5 ? 0.42 : 0.2, "square", 0.045, index * 0.16);
        });
        [784, 988, 1175].forEach(function(note, index) {
            tone(note, 0.46, "triangle", 0.025, 0.98 + index * 0.12);
        });
    }

    return {
        unlock: function() { getContext(); },
        positive: positive,
        penalty: penalty,
        police: police,
        wrongChoice: wrongChoice,
        victory: victory,
        toggle: function() {
            enabled = !enabled;
            return enabled;
        }
    };
}());

if (soundToggle) {
    soundToggle.addEventListener("click", function() {
        const enabled = gameAudio.toggle();
        soundToggle.textContent = enabled ? "🔊 SES AÇIK" : "🔇 SES KAPALI";
        soundToggle.setAttribute("aria-pressed", String(enabled));
        if (enabled) gameAudio.unlock();
    });
}

startButton.addEventListener("click", startGame);
restartButton.addEventListener("click", startGame);


function startGame() {
    gameAudio.unlock();
    startScreen.classList.add("hidden");
    gameScreen.classList.remove("hidden");
    endScreen.classList.add("hidden");
    noteScreen.classList.add("hidden");
    choiceScreen.classList.add("hidden");

    score = 0;
    tofasCount = 0;
    gameRunning = true;
    gamePaused = false;
    keys = {};

    tofasNoteShown = false;
    porscheNoteShown = false;
    motorNoteShown = false;
    mcqueenNoteShown = false;
    car1NoteShown = false;
    car2NoteShown = false;
    car3NoteShown = false;
    askedChoiceQuestions = new Set();

    objects.innerHTML = "";

    playerX =
        (gameArea.clientWidth - player.offsetWidth) / 2;

    playerY =
        gameArea.clientHeight -
        player.offsetHeight -
        35;

    player.style.left = playerX + "px";
    player.style.top = playerY + "px";

    updateHUD();

    clearInterval(objectInterval);
    objectInterval = setInterval(spawnObject, 750);

    cancelAnimationFrame(animationFrame);
    gameLoop();
}


function gameLoop() {
    if (!gameRunning) return;

    if (!gamePaused) {
        movePlayer();
        updateObjects();
        moveRoad();
    }

    animationFrame = requestAnimationFrame(gameLoop);
}


document.addEventListener("keydown", function(event) {
    keys[event.key] = true;
});

document.addEventListener("keyup", function(event) {
    keys[event.key] = false;
});


function setupMobileButton(id, key) {
    const button = document.getElementById(id);

    button.addEventListener("touchstart", function(event) {
        event.preventDefault();
        keys[key] = true;
    });

    button.addEventListener("touchend", function(event) {
        event.preventDefault();
        keys[key] = false;
    });

    button.addEventListener("touchcancel", function() {
        keys[key] = false;
    });
}

setupMobileButton("upBtn", "ArrowUp");
setupMobileButton("downBtn", "ArrowDown");
setupMobileButton("leftBtn", "ArrowLeft");
setupMobileButton("rightBtn", "ArrowRight");


function movePlayer() {
    const maxX = gameArea.clientWidth - player.offsetWidth;
    const maxY = gameArea.clientHeight - player.offsetHeight;

    if (keys["ArrowLeft"]) {
        playerX -= PLAYER_SPEED / 60;
    }

    if (keys["ArrowRight"]) {
        playerX += PLAYER_SPEED / 60;
    }

    if (keys["ArrowUp"]) {
        playerY -= PLAYER_SPEED / 60;
    }

    if (keys["ArrowDown"]) {
        playerY += PLAYER_SPEED / 60;
    }

    playerX = Math.max(0, Math.min(maxX, playerX));
    playerY = Math.max(0, Math.min(maxY, playerY));

    player.style.left = playerX + "px";
    player.style.top = playerY + "px";
}


function moveRoad() {
    const lines = document.querySelectorAll(".road-line");

    lines.forEach(function(line) {
        let top = parseFloat(getComputedStyle(line).top);

        top += 4;

        if (top > gameArea.clientHeight) {
            top = -80;
        }

        line.style.top = top + "px";
    });
}


function spawnObject() {
    if (!gameRunning || gamePaused) return;

    const random = Math.random();

    const hasUnaskedChoiceQuestion =
        choiceQuestions.some(function(question) {
            return !askedChoiceQuestions.has(question.id);
        });

    const questionSignAlreadyOnRoad =
        objects.querySelector(".question-sign") !== null;

    const canSpawnQuestionSign =
        score >= 700 &&
        hasUnaskedChoiceQuestion &&
        !questionSignAlreadyOnRoad;

    const questionSignChance =
        window.innerWidth <= 700 ? 0.22 : 0.12;

    if (
        canSpawnQuestionSign &&
        random >= 1 - questionSignChance
    ) {
        createQuestionSign();
        return;
    }

    // Bu değişken yalnızca bir kez tanımlı.
    const trafficRoll = canSpawnQuestionSign
        ? random / (1 - questionSignChance)
        : random;

    if (trafficRoll < 0.03) {
        createPorsche();
    } else if (trafficRoll < 0.15) {
        createPolice();
    } else if (trafficRoll < 0.22) {
        createMotor();
    } else if (trafficRoll < 0.29) {
        createMcQueen();
    } else if (trafficRoll < 0.35) {
        createTofas();
    } else if (trafficRoll < 0.47) {
        createPower();
    } else if (trafficRoll < 0.72) {
        createTraffic();
    } else {
        createStar();
    }
}


function createQuestionSign() {
    const sign = document.createElement("div");

    sign.classList.add("question-sign");
    sign.textContent = "?";
    sign.setAttribute("aria-label", "Soru tabelası");
    sign.style.left = randomX(58) + "px";
    sign.style.top = "-65px";
    sign.dataset.type = "questionSign";

    objects.appendChild(sign);
}


function createStar() {
    const star = document.createElement("div");

    star.classList.add("star");
    star.textContent = "✦";
    star.style.left = randomX(35) + "px";
    star.style.top = "-40px";
    star.dataset.type = "star";

    objects.appendChild(star);
}


function createTofas() {
    const tofas = document.createElement("img");

    tofas.classList.add("tofas");
    tofas.src = "kayra3.png";
    tofas.alt = "Tofaş";
    tofas.style.left = randomX(80) + "px";
    tofas.style.top = "-70px";
    tofas.dataset.type = "tofas";

    objects.appendChild(tofas);
}


function createPorsche() {
    const porsche = document.createElement("img");

    porsche.classList.add("traffic-image", "porsche");
    porsche.src = "porsche911.png";
    porsche.alt = "Porsche";
    porsche.style.left = randomX(85) + "px";
    porsche.style.top = "-60px";
    porsche.dataset.type = "porsche";

    objects.appendChild(porsche);
}


function createPolice() {
    const police = document.createElement("img");

    police.classList.add("traffic-image", "kitypolis");
    police.src = "kitypolis.png";
    police.alt = "Kitypolis";
    police.style.left = randomX(75) + "px";
    police.style.top = "-60px";
    police.dataset.type = "kitypolis";

    objects.appendChild(police);
}


function createMotor() {
    const motor = document.createElement("img");

    motor.classList.add("traffic-image", "motor");
    motor.src = "motor.png";
    motor.alt = "Motor Kayra";
    motor.style.left = randomX(70) + "px";
    motor.style.top = "-70px";
    motor.dataset.type = "motor";

    objects.appendChild(motor);
}


function createMcQueen() {
    const mcqueen = document.createElement("img");

    mcqueen.classList.add("traffic-image", "mcqueen");
    mcqueen.src = "mcqueen.png";
    mcqueen.alt = "McQueen Kayra";
    mcqueen.style.left = randomX(80) + "px";
    mcqueen.style.top = "-70px";
    mcqueen.dataset.type = "mcqueen";

    objects.appendChild(mcqueen);
}


function createPower() {
    const power = document.createElement("div");

    power.classList.add("power");

    const type = Math.floor(Math.random() * 3) + 1;

    power.classList.add("type" + type);
    power.textContent = "✦";
    power.dataset.type = "power" + type;
    power.style.left = randomX(35) + "px";
    power.style.top = "-45px";

    objects.appendChild(power);
}


function createTraffic() {
    const traffic = document.createElement("img");

    const trafficCars = [
        "car1.png",
        "car2.png",
        "car3.png"
    ];

    const randomIndex =
        Math.floor(Math.random() * trafficCars.length);

    const randomCar = trafficCars[randomIndex];

    traffic.src = randomCar;
    traffic.alt = "Normal trafik arabası";
    traffic.classList.add("traffic-image", "normal-car");
    traffic.style.left = randomX(65) + "px";
    traffic.style.top = "-60px";
    traffic.dataset.type = "traffic";
    traffic.dataset.car = randomCar.replace(".png", "");

    objects.appendChild(traffic);
}


function updateObjects() {
    const allObjects = objects.children;

    for (let i = allObjects.length - 1; i >= 0; i--) {
        const object = allObjects[i];

        let top = parseFloat(object.style.top);
        top += 5;
        object.style.top = top + "px";

        if (isColliding(object)) {
            handleCollision(object);

            if (gamePaused) {
                break;
            }

            continue;
        }

        if (top > gameArea.clientHeight + 100) {
            object.remove();
        }
    }
}


function isColliding(object) {
    const playerRect = player.getBoundingClientRect();
    const objectRect = object.getBoundingClientRect();

    return !(
        playerRect.right < objectRect.left ||
        playerRect.left > objectRect.right ||
        playerRect.bottom < objectRect.top ||
        playerRect.top > objectRect.bottom
    );
}


function handleCollision(object) {
    const type = object.dataset.type;

    let shouldShowNote = false;
    let shouldShowChoice = false;
    let noteType = "";

    if (type === "questionSign") {
        shouldShowChoice = true;
    } else if (type === "star") {
        score += STAR_POINTS;
        gameAudio.positive(STAR_POINTS, "star");
        showMessage("+5 ✦");
    } else if (type === "tofas") {
        score += TOFAS_POINTS;
        gameAudio.positive(TOFAS_POINTS, "tofas");
        tofasCount++;
        showMessage("+50 TOFAŞ!");

        if (!tofasNoteShown) {
            tofasNoteShown = true;
            shouldShowNote = true;
            noteType = "tofas";
        }
    } else if (
        type === "power1" ||
        type === "power2" ||
        type === "power3"
    ) {
        score += POWER_POINTS;
        gameAudio.positive(POWER_POINTS, "power");
        showMessage("+15 ✦");
    } else if (type === "porsche") {
        score += PORSCHE_POINTS;
        gameAudio.positive(PORSCHE_POINTS, "porsche");
        showMessage("+100 PORSCHE!");

        if (!porscheNoteShown) {
            porscheNoteShown = true;
            shouldShowNote = true;
            noteType = "porsche";
        }
    } else if (type === "kitypolis") {
        score = Math.max(0, score - POLICE_PENALTY);
        gameAudio.police();
        showMessage("-100 KİTYPOLİS");
        shouldShowNote = true;
        noteType = "kitypolis";
    } else if (type === "motor") {
        score = Math.max(0, score - MOTOR_PENALTY);
        gameAudio.penalty(MOTOR_PENALTY);
        showMessage("-50 MOTOR");

        if (!motorNoteShown) {
            motorNoteShown = true;
            shouldShowNote = true;
            noteType = "motor";
        }
    } else if (type === "mcqueen") {
        score += MCQUEEN_POINTS;
        gameAudio.positive(MCQUEEN_POINTS, "mcqueen");
        showMessage("+100 MCQUEEN!");

        if (!mcqueenNoteShown) {
            mcqueenNoteShown = true;
            shouldShowNote = true;
            noteType = "mcqueen";
        }
    } else if (type === "traffic") {
        score = Math.max(0, score - NORMAL_CAR_PENALTY);
        gameAudio.penalty(NORMAL_CAR_PENALTY);
        showMessage("-10");

        const car = object.dataset.car;

        if (car === "car1") {
            shouldShowNote = true;
            noteType = "car1";
        } else if (car === "car2") {
            shouldShowNote = true;
            noteType = "car2";
        } else if (car === "car3") {
            shouldShowNote = true;
            noteType = "car3";
        }
    }

    object.remove();
    updateHUD();

    if (score >= TARGET_SCORE && gameRunning) {
        endGame();
        return;
    }

    if (shouldShowChoice) {
        showChoiceQuestion();
        return;
    }

    if (shouldShowNote) {
        showNote(noteType);
    }
}


function showNote(type) {
    gamePaused = true;
    noteScreen.classList.remove("hidden");

    switch (type) {
        case "tofas":
            noteTitle.textContent = "MAVİ TOFASI ALDİN!!";
            noteText.textContent =
                "öncelikle afrn. Kayra'nin diger bok rengi tofaslarinin aksine mavi tofasi bi tik daha iyi, hadi yine iyisin...+25 puani kaptin. (söylentilere gore kayra bu mavi tofasi ebrara verecekmis!!)";
            break;

        case "porsche":
            noteTitle.textContent = "★ EBRAR'IN PORSCHE 911 TURBO S'i ★";
            noteText.textContent =
                "EBRARIN MUKEMMEL, SUPER, ULTRA GUZEL VE KAYRANIN ASLA SAHİP OLMAYACAGI TURBO S'i iLE KARSILASTIN! (asla bi porsche 911 turbo s'in olamayacak kayra,sil aklindan bunu.) sanslisin, hatrima + 100 puan kazandin. ";
            break;

        case "kitypolis":
            noteTitle.textContent = "KITTY POLİS'E YAKALANDİN ENAYİİ";
            noteText.textContent =
                "Trafik kurallarına uymadigin için Kitty polis pesine düstü. -100 CEZA YEDİN ENAYİ OYUNDA BARİ CEZA YEME.";
            break;

        case "motor":
            noteTitle.textContent = "MOTORCU KAYRA MALİ";
            noteText.textContent =
                "Motor süren Kayra mali burada da trafigi riske attı. Birazdan da tira girip ameliyat olacak. -50 puan yedin ve sirtindan agir hasar aldın. (not: kayra gibi mal olup tira girmeyiniz. tsklr, not bitti.) ";
            break;

        case "mcqueen":
            noteTitle.textContent = "MCQUEEN KAYRA";
            noteText.textContent =
                "Kendini mcqueen sanan kayra'ya denk geldin, ltfn gerceklige don.. hayal dunyan icin sana +100 puan yazdim. (mor araba ayniben buarada.)";
            break;

        case "car1":
            noteTitle.textContent = "PASSAT'A ÇARPTİN";
            noteText.textContent =
                "kuslar bu arabayi cok sevdigini soyledi.. umarim bir gun passatin olur. passatcilara bulasmamalıydın, -10 puan.";
            break;

        case "car2":
            noteTitle.textContent = "YENİ KASA BMW i3(mus yani)";
            noteText.textContent =
                "ya bu cirkin arabaya iyi ki carptin ama sirf gicikligima -10 puan verecegim sen kusura bak.";
            break;

        case "car3":
            noteTitle.textContent = "TIRA GİRDİN!!";
            noteText.textContent =
                "lutfen dur artik. (brabus mrabus bir sey gevelemissin o bir araba bile degilmis ayrica bn de bulamadim yani artik o bir tir.  -10 puan kaybi ve +1 travma kazandin.";
            break;
    }
}


function showChoiceQuestion() {
    const remainingQuestions =
        choiceQuestions.filter(function(question) {
            return !askedChoiceQuestions.has(question.id);
        });

    if (remainingQuestions.length === 0) {
        return;
    }

    gamePaused = true;

    currentChoiceQuestion =
        remainingQuestions[
            Math.floor(Math.random() * remainingQuestions.length)
        ];

    askedChoiceQuestions.add(currentChoiceQuestion.id);

    choiceQuestion.textContent =
        currentChoiceQuestion.question;

    choiceButtonA.textContent =
        currentChoiceQuestion.a;

    choiceButtonB.textContent =
        currentChoiceQuestion.b;

    choiceButtonA.disabled = false;
    choiceButtonB.disabled = false;
    choiceButtonA.style.display = "";
    choiceButtonB.style.display = "";

    choiceResult.textContent = "";
    choiceResult.classList.add("hidden");
    choiceContinueButton.classList.add("hidden");

    choiceScreen.classList.remove("hidden");
}


function selectChoice(option) {
    if (!currentChoiceQuestion) {
        return;
    }
if (currentChoiceQuestion.forceA && option === "B") {
    gameAudio.wrongChoice();
    choiceResult.textContent =
        "??? TUH sistem cokmus ya bu secenek isaretlenmiyor.. baksana allahin isine ☹️ 1. secenegi isaretlemezsen oyuna devam edemeyeceksin..☹️☹️ napalim  ";
    choiceResult.classList.remove("hidden");
    choiceButtonB.style.display = "none";
    choiceButtonA.textContent =
        "fenerbahceliyim tabii ki bu da soru mu ya";

    return;
}

    const isA = option === "A";
    const points = isA
        ? currentChoiceQuestion.pointsA
        : currentChoiceQuestion.pointsB;

    score = Math.max(0, score + points);
    if (points > 0) gameAudio.positive(points, "choice");
    if (points < 0) gameAudio.penalty(Math.abs(points));
    updateHUD();

    if (askedChoiceQuestions.size === choiceQuestions.length) {
        objects
            .querySelectorAll(".question-sign")
            .forEach(function(sign) {
                sign.remove();
            });
    }

    choiceResult.textContent = isA
        ? currentChoiceQuestion.resultA
        : currentChoiceQuestion.resultB;

    choiceResult.classList.remove("hidden");
    choiceButtonA.disabled = true;
    choiceButtonB.disabled = true;
    choiceContinueButton.classList.remove("hidden");
}


choiceButtonA.addEventListener("click", function() {
    selectChoice("A");
});

choiceButtonB.addEventListener("click", function() {
    selectChoice("B");
});

choiceContinueButton.addEventListener("click", function() {
    choiceScreen.classList.add("hidden");
    currentChoiceQuestion = null;

    if (score >= TARGET_SCORE) {
        endGame();
    } else {
        resumeGame();
    }
});


function resumeGame() {
    clearNearbyObjects();
    gamePaused = false;
}


function clearNearbyObjects() {
    const playerRect = player.getBoundingClientRect();

    Array.from(objects.children).forEach(function(object) {
        const objectRect = object.getBoundingClientRect();

        const nearPlayerHorizontally =
            objectRect.right >= playerRect.left - 25 &&
            objectRect.left <= playerRect.right + 25;

        const nearPlayerVertically =
            objectRect.bottom >= playerRect.top - 110 &&
            objectRect.top <= playerRect.bottom + 110;

        if (nearPlayerHorizontally && nearPlayerVertically) {
            object.remove();
        }
    });
}


continueButton.addEventListener("click", function() {
    noteScreen.classList.add("hidden");
    resumeGame();
});


function updateHUD() {
    scoreElement.textContent =
        String(score).padStart(5, "0");

    goalElement.textContent =
        String(TARGET_SCORE).padStart(5, "0");

    tofasCountElement.textContent =
        tofasCount;
}


function showMessage(text) {
    clearTimeout(messageTimeout);

    gameMessage.textContent = text;
    gameMessage.classList.remove("show");

    void gameMessage.offsetWidth;

    gameMessage.classList.add("show");

    messageTimeout = setTimeout(function() {
        gameMessage.classList.remove("show");
    }, 1200);
}


function randomX(width) {
    const max = gameArea.clientWidth - width;

    return Math.floor(
        Math.random() * Math.max(max, 1)
    );
}


function endGame() {
    gameAudio.victory();
    gameRunning = false;
    gamePaused = true;

    clearInterval(objectInterval);
    clearTimeout(messageTimeout);

    objects.innerHTML = "";

    noteScreen.classList.add("hidden");
    choiceScreen.classList.add("hidden");

    finalScore.textContent =
        `SCORE: ${String(score).padStart(5, "0")}`;

    finalCar.src = "kayra3.png";
    endScreen.classList.remove("hidden");

    startCelebration();
}


function startCelebration() {
    const symbols = ["✳", "✦", "✧"];
    let count = 0;

    const celebration = setInterval(function() {
        const star = document.createElement("div");

        star.classList.add("celebration-star");
        star.textContent =
            symbols[Math.floor(Math.random() * symbols.length)];

        star.style.left =
            Math.random() * 100 + "vw";

        star.style.animationDuration =
            (2 + Math.random() * 2) + "s";

        document.body.appendChild(star);

        setTimeout(function() {
            star.remove();
        }, 4500);

        count++;

        if (count >= 30) {
            clearInterval(celebration);
        }
    }, 130);
}
