import * as THREE from
  "https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js";


/* =========================================================
   DOM
========================================================= */

const sceneCanvas = document.querySelector("#scene");

const introUI =
  document.querySelector("#intro-ui");

const enterButton =
  document.querySelector("#enter-world");

const loadingScreen =
  document.querySelector("#loading-screen");

const loadingProgress =
  document.querySelector("#loading-progress");

const worldHud =
  document.querySelector("#world-hud");

const tooltip =
  document.querySelector("#tooltip");

const tooltipTitle =
  document.querySelector("#tooltip-title");

const tooltipDescription =
  document.querySelector("#tooltip-description");

const infoPanel =
  document.querySelector("#info-panel");

const closePanelButton =
  document.querySelector("#close-panel");

const backRoomButton =
  document.querySelector("#back-room");

const resetButton =
  document.querySelector("#hud-reset");

const panelNumber =
  document.querySelector("#panel-number");

const panelKicker =
  document.querySelector("#panel-kicker");

const panelTitle =
  document.querySelector("#panel-title");

const panelDescription =
  document.querySelector("#panel-description");

const panelBody =
  document.querySelector("#panel-body");

const mobileHint =
  document.querySelector("#mobile-hint");


/* =========================================================
   THREE.JS CORE
========================================================= */

const scene =
  new THREE.Scene();

scene.background =
  new THREE.Color(0x11100f);

scene.fog =
  new THREE.Fog(
    0x11100f,
    12,
    28
  );


const camera =
  new THREE.PerspectiveCamera(
    46,
    window.innerWidth /
      window.innerHeight,
    0.1,
    60
  );


const renderer =
  new THREE.WebGLRenderer({
    canvas: sceneCanvas,
    antialias: true,
    powerPreference:
      "high-performance"
  });


renderer.setPixelRatio(
  Math.min(
    window.devicePixelRatio,
    1.75
  )
);

renderer.setSize(
  window.innerWidth,
  window.innerHeight
);

renderer.outputColorSpace =
  THREE.SRGBColorSpace;

renderer.toneMapping =
  THREE.ACESFilmicToneMapping;

renderer.toneMappingExposure =
  1.08;

renderer.shadowMap.enabled =
  true;

renderer.shadowMap.type =
  THREE.PCFSoftShadowMap;


/* =========================================================
   CLOCK
========================================================= */

const clock =
  new THREE.Clock();


/* =========================================================
   RAYCASTING
========================================================= */

const raycaster =
  new THREE.Raycaster();

const pointer =
  new THREE.Vector2(
    -10,
    -10
  );


/* =========================================================
   STATE
========================================================= */

const interactiveObjects = [];

const animatedObjects = [];

let hoveredEntry = null;

let selectedEntry = null;

let worldEntered = false;

let pointerDown = false;

let dragged = false;

let lastPointer = {
  x: 0,
  y: 0
};

let targetYaw = 0;

let targetPitch = 0;


/* =========================================================
   COLORS
========================================================= */

const COLORS = {

  wall: 0x262321,

  wall2: 0x312d2a,

  floor: 0x151515,

  wood: 0x62412f,

  woodDark: 0x35241c,

  cream: 0xd8c9b5,

  orange: 0xff7a3d,

  blue: 0x55b8ff,

  green: 0x77d18a,

  white: 0xf4eee6,

  black: 0x111111,

  metal: 0x74716e
};


/* =========================================================
   ROOM CAMERA
========================================================= */

const roomCamera = {

  position:
    new THREE.Vector3(
      7.4,
      5.3,
      9.2
    ),

  target:
    new THREE.Vector3(
      0,
      2.2,
      0
    )
};


const cameraState = {

  position:
    roomCamera.position.clone(),

  target:
    roomCamera.target.clone(),

  fromPosition:
    roomCamera.position.clone(),

  fromTarget:
    roomCamera.target.clone(),

  toPosition:
    roomCamera.position.clone(),

  toTarget:
    roomCamera.target.clone(),

  progress: 1
};


/* =========================================================
   MATERIAL HELPERS
========================================================= */

function mat(
  color,
  roughness = 0.72,
  metalness = 0.02,
  emissive = 0,
  emissiveIntensity = 0
) {

  return new THREE.MeshStandardMaterial({

    color,

    roughness,

    metalness,

    emissive,

    emissiveIntensity

  });
}


/* =========================================================
   GEOMETRY HELPERS
========================================================= */

function box(
  width,
  height,
  depth,
  material
) {

  const geometry =
    new THREE.BoxGeometry(
      width,
      height,
      depth
    );

  const mesh =
    new THREE.Mesh(
      geometry,
      material
    );

  mesh.castShadow = true;

  mesh.receiveShadow = true;

  return mesh;
}


function cyl(
  radius,
  height,
  material,
  segments = 20
) {

  const mesh =
    new THREE.Mesh(

      new THREE.CylinderGeometry(
        radius,
        radius,
        height,
        segments
      ),

      material

    );

  mesh.castShadow = true;

  mesh.receiveShadow = true;

  return mesh;
}


function sphere(
  radius,
  material,
  segments = 20
) {

  const mesh =
    new THREE.Mesh(

      new THREE.SphereGeometry(
        radius,
        segments,
        segments
      ),

      material

    );

  mesh.castShadow = true;

  mesh.receiveShadow = true;

  return mesh;
}


function roundedCube(
  width,
  height,
  depth,
  material
) {

  const group =
    new THREE.Group();

  const body =
    box(
      width,
      height,
      depth,
      material
    );

  group.add(body);

  return group;
}


/* =========================================================
   INTERACTION SYSTEM
========================================================= */

function addInteractive(
  group,
  config
) {

  group.traverse(
    (child) => {

      if (child.isMesh) {

        child.userData.interactiveRoot =
          group;

        child.userData.baseScale =
          child.scale.clone();
      }

    }
  );


  const entry = {

    ...config,

    object: group

  };


  interactiveObjects.push(
    entry
  );


  group.userData.interactiveEntry =
    entry;


  return group;
}


/* =========================================================
   FLOOR
========================================================= */

function makeFloor() {

  const floor =
    box(
      18,
      0.35,
      16,
      mat(
        COLORS.floor,
        0.9
      )
    );

  floor.position.y =
    -0.18;

  scene.add(floor);


  const rug =
    box(
      7.8,
      0.06,
      5.4,
      mat(
        0x3a302b,
        0.95
      )
    );

  rug.position.set(
    0.2,
    0.03,
    1.5
  );

  scene.add(rug);


  for (
    let x = -7;
    x <= 7;
    x += 2
  ) {

    const line =
      box(
        0.025,
        0.015,
        15,
        mat(
          0x24211f,
          1
        )
      );

    line.position.set(
      x,
      0.01,
      0
    );

    scene.add(line);
  }
}


/* =========================================================
   WALLS
========================================================= */

function makeWalls() {

  const back =
    box(
      18,
      8,
      0.35,
      mat(
        COLORS.wall,
        0.95
      )
    );

  back.position.set(
    0,
    3.8,
    -5.6
  );

  scene.add(back);


  const left =
    box(
      0.35,
      8,
      11.2,
      mat(
        COLORS.wall2,
        0.95
      )
    );

  left.position.set(
    -8.8,
    3.8,
    0
  );

  scene.add(left);


  const trim =
    box(
      18,
      0.12,
      0.14,
      mat(
        COLORS.cream,
        0.85
      )
    );

  trim.position.set(
    0,
    7.3,
    -5.38
  );

  scene.add(trim);
}


/* =========================================================
   DESK
========================================================= */

function makeDesk() {

  const desk =
    new THREE.Group();


  const top =
    box(
      6.4,
      0.34,
      2.2,
      mat(
        COLORS.wood,
        0.62
      )
    );

  top.position.y =
    3.0;

  desk.add(top);


  for (
    const x of [-2.65, 2.65]
  ) {

    const leg =
      box(
        0.34,
        3,
        0.34,
        mat(
          COLORS.woodDark,
          0.72
        )
      );

    leg.position.set(
      x,
      1.5,
      0
    );

    desk.add(leg);


    const foot =
      box(
        0.65,
        0.18,
        1.65,
        mat(
          COLORS.woodDark,
          0.82
        )
      );

    foot.position.set(
      x,
      0.1,
      0
    );

    desk.add(foot);
  }


  const drawer =
    box(
      1.4,
      0.7,
      1.75,
      mat(
        COLORS.woodDark,
        0.7
      )
    );

  drawer.position.set(
    1.65,
    2.42,
    0
  );

  desk.add(drawer);


  desk.position.set(
    0.5,
    0,
    -0.4
  );


  addInteractive(
    desk,
    {

      key: "experience",

      title: "EXPERIENCE",

      description:
        "How I build, learn and turn experiments into working projects.",

      cameraPosition:
        new THREE.Vector3(
          5.5,
          4.2,
          4.7
        ),

      cameraTarget:
        new THREE.Vector3(
          1,
          2.8,
          -0.4
        ),

      section: "experience"

    }
  );


  scene.add(desk);
}


/* =========================================================
   MONITOR
========================================================= */

function makeMonitor() {

  const group =
    new THREE.Group();


  const screenMat =
    mat(
      0x14191d,
      0.42,
      0.12,
      COLORS.blue,
      0.55
    );


  const frame =
    box(
      3.8,
      2.35,
      0.22,
      mat(
        0x181818,
        0.4,
        0.35
      )
    );

  group.add(frame);


  const screen =
    box(
      3.35,
      1.9,
      0.04,
      screenMat
    );

  screen.position.z =
    0.13;

  group.add(screen);


  const base =
    box(
      0.7,
      0.12,
      0.65,
      mat(
        COLORS.metal,
        0.5,
        0.5
      )
    );

  base.position.y =
    -1.42;

  group.add(base);


  const stem =
    box(
      0.14,
      0.65,
      0.14,
      mat(
        COLORS.metal,
        0.5,
        0.5
      )
    );

  stem.position.y =
    -1.08;

  group.add(stem);


  const codeMat =
    mat(
      0x9bdcff,
      0.5,
      0,
      COLORS.blue,
      0.45
    );


  for (
    let i = 0;
    i < 8;
    i++
  ) {

    const line =
      box(
        0.35 +
          (i % 3) *
            0.18,

        0.035,

        0.025,

        codeMat
      );

    line.position.set(
      -1.35 +
        (i % 2) *
          0.1,

      0.67 -
        i *
          0.18,

      0.17
    );

    group.add(line);
  }


  const status =
    sphere(
      0.055,
      mat(
        COLORS.green,
        0.4,
        0,
        COLORS.green,
        1.3
      ),
      16
    );

  status.position.set(
    1.42,
    0.72,
    0.17
  );

  group.add(status);


  const aiText =
    box(
      0.72,
      0.28,
      0.03,
      mat(
        COLORS.orange,
        0.35,
        0,
        COLORS.orange,
        0.9
      )
    );

  aiText.position.set(
    0.95,
    0.42,
    0.17
  );

  group.add(aiText);


  group.position.set(
    -0.5,
    4.45,
    -1.35
  );


  addInteractive(
    group,
    {

      key: "projects",

      title: "PROJECTS",

      description:
        "Explore AI experiments, web applications and creative builds.",

      cameraPosition:
        new THREE.Vector3(
          2.8,
          4.65,
          2.8
        ),

      cameraTarget:
        new THREE.Vector3(
          -0.5,
          4.2,
          -1.2
        ),

      section: "projects"

    }
  );


  scene.add(group);
}


/* =========================================================
   KEYBOARD + MOUSE
========================================================= */

function makeKeyboard() {

  const group =
    new THREE.Group();


  const base =
    box(
      2.0,
      0.12,
      0.72,
      mat(
        0x222222,
        0.65
      )
    );

  group.add(base);


  for (
    let i = 0;
    i < 24;
    i++
  ) {

    const key =
      box(
        0.13,
        0.055,
        0.12,
        mat(
          0xb7a995,
          0.72
        )
      );

    key.position.set(

      -0.83 +
        (i % 12) *
          0.15,

      0.09,

      -0.22 +
        Math.floor(i / 12) *
          0.23

    );

    group.add(key);
  }


  group.position.set(
    -0.2,
    3.22,
    0.15
  );

  scene.add(group);


  const mouse =
    new THREE.Group();


  const mouseBody =
    sphere(
      0.26,
      mat(
        0x272727,
        0.5
      )
    );

  mouseBody.scale.set(
    0.82,
    0.6,
    1.15
  );

  mouse.add(mouseBody);


  const wheel =
    box(
      0.06,
      0.1,
      0.09,
      mat(
        COLORS.orange,
        0.4,
        0,
        COLORS.orange,
        0.7
      )
    );

  wheel.position.set(
    0,
    0.1,
    -0.03
  );

  mouse.add(wheel);


  mouse.position.set(
    1.2,
    3.2,
    0.2
  );

  scene.add(mouse);
}


/* =========================================================
   ROBOT
========================================================= */

function makeRobot() {

  const group =
    new THREE.Group();


  const body =
    roundedCube(
      0.95,
      1.0,
      0.7,
      mat(
        0xaaa39a,
        0.5,
        0.12
      )
    );

  body.position.y =
    0.7;

  group.add(body);


  const head =
    roundedCube(
      1.05,
      0.75,
      0.8,
      mat(
        0xc9c1b7,
        0.48,
        0.12
      )
    );

  head.position.y =
    1.55;

  group.add(head);


  const eyeMat =
    mat(
      COLORS.blue,
      0.28,
      0.05,
      COLORS.blue,
      2.4
    );


  for (
    const x of [-0.25, 0.25]
  ) {

    const eye =
      sphere(
        0.11,
        eyeMat,
        16
      );

    eye.position.set(
      x,
      1.6,
      0.42
    );

    group.add(eye);
  }


  const antenna =
    cyl(
      0.045,
      0.35,
      mat(
        COLORS.metal,
        0.4,
        0.5
      )
    );

  antenna.position.y =
    2.08;

  group.add(antenna);


  const orb =
    sphere(
      0.09,
      mat(
        COLORS.orange,
        0.3,
        0,
        COLORS.orange,
        2
      )
    );

  orb.position.y =
    2.28;

  group.add(orb);


  for (
    const x of [-0.62, 0.62]
  ) {

    const arm =
      cyl(
        0.12,
        0.65,
        mat(
          0x8d8882,
          0.55,
          0.15
        )
      );

    arm.position.set(
      x,
      0.7,
      0
    );

    arm.rotation.z =
      x > 0
        ? -0.22
        : 0.22;

    group.add(arm);
  }


  group.position.set(
    2.15,
    3.15,
    -1.15
  );


  addInteractive(
    group,
    {

      key: "ai",

      title: "AI EXPERIMENTS",

      description:
        "Meet the little assistant that represents my obsession with experimenting with AI.",

      cameraPosition:
        new THREE.Vector3(
          4,
          4.6,
          2
        ),

      cameraTarget:
        new THREE.Vector3(
          2.1,
          4,
          -1.15
        ),

      section: "ai"

    }
  );


  animatedObjects.push({
    object: group,
    type: "robot",
    phase: 0.7
  });


  scene.add(group);
}


/* =========================================================
   BOOKSHELF
========================================================= */

function makeBookshelf() {

  const shelf =
    new THREE.Group();


  const wood =
    mat(
      COLORS.woodDark,
      0.78
    );


  const sideL =
    box(
      0.28,
      5.5,
      1,
      wood
    );

  const sideR =
    sideL.clone();


  sideL.position.x =
    -2.1;

  sideR.position.x =
    2.1;


  shelf.add(
    sideL,
    sideR
  );


  for (
    let y = 0.35;
    y <= 5;
    y += 1.45
  ) {

    const board =
      box(
        4.2,
        0.16,
        1,
        wood
      );

    board.position.y =
      y;

    shelf.add(board);
  }


  const bookColors = [

    0xd46c48,

    0x5b88b8,

    0xd2b46a,

    0x7b9b78,

    0x9c6b9d,

    0xb8a07d,

    0x597b88,

    0xc36a52

  ];


  let bookIndex = 0;


  for (
    let row = 0;
    row < 3;
    row++
  ) {

    let x = -1.65;

    const count =
      row === 1
        ? 6
        : 7;


    for (
      let i = 0;
      i < count;
      i++
    ) {

      const height =
        0.75 +
        ((i + row) % 3) *
          0.16;

      const width =
        0.28 +
        ((i + 1) % 2) *
          0.08;


      const book =
        box(
          width,
          height,
          0.68,

          mat(
            bookColors[
              bookIndex %
                bookColors.length
            ],
            0.8
          )
        );


      book.position.set(

        x + width / 2,

        0.43 +
          row *
            1.45 +
          height / 2,

        0

      );


      shelf.add(book);

      x +=
        width +
        0.08;

      bookIndex++;
    }
  }


  shelf.position.set(
    -6.55,
    0.55,
    -5
  );


  addInteractive(
    shelf,
    {

      key: "skills",

      title: "LEARNING",

      description:
        "What I'm exploring: AI, Python, JavaScript, Three.js, design and creativity.",

      cameraPosition:
        new THREE.Vector3(
          -3.9,
          4.3,
          -1.4
        ),

      cameraTarget:
        new THREE.Vector3(
          -6.4,
          3,
          -5
        ),

      section: "skills"

    }
  );


  scene.add(shelf);
}


/* =========================================================
   HEADPHONES
========================================================= */

function makeHeadphones() {

  const group =
    new THREE.Group();


  const band =
    new THREE.Mesh(

      new THREE.TorusGeometry(
        0.62,
        0.085,
        10,
        32,
        Math.PI
      ),

      mat(
        0x292929,
        0.45,
        0.35
      )

    );


  band.rotation.z =
    Math.PI;


  group.add(band);


  for (
    const x of [-0.62, 0.62]
  ) {

    const cup =
      sphere(
        0.23,
        mat(
          0x242424,
          0.42,
          0.3
        )
      );

    cup.position.x =
      x;

    group.add(cup);


    const cushion =
      sphere(
        0.15,
        mat(
          COLORS.orange,
          0.6
        )
      );

    cushion.position.set(
      x,
      0,
      0.16
    );

    group.add(cushion);
  }


  group.position.set(
    3,
    3.48,
    0.35
  );


  addInteractive(
    group,
    {

      key: "focus",

      title: "FOCUS MODE",

      description:
        "Headphones on. Notifications off. Build mode activated.",

      cameraPosition:
        new THREE.Vector3(
          4.3,
          3.9,
          3.3
        ),

      cameraTarget:
        new THREE.Vector3(
          3,
          3.4,
          0.35
        ),

      section: "focus"

    }
  );


  scene.add(group);
}


/* =========================================================
   PHONE
========================================================= */

function makePhone() {

  const group =
    new THREE.Group();


  const phone =
    box(
      0.62,
      1.05,
      0.08,
      mat(
        0x151515,
        0.32,
        0.45
      )
    );

  group.add(phone);


  const screen =
    box(
      0.48,
      0.8,
      0.025,
      mat(
        0x1a2427,
        0.25,
        0,
        COLORS.orange,
        0.45
      )
    );

  screen.position.z =
    0.055;

  group.add(screen);


  const dot =
    sphere(
      0.045,
      mat(
        COLORS.orange,
        0.3,
        0,
        COLORS.orange,
        1.5
      )
    );

  dot.position.set(
    0,
    0.2,
    0.08
  );

  group.add(dot);


  group.position.set(
    -1.85,
    3.4,
    0.3
  );


  addInteractive(
    group,
    {

      key: "contact",

      title: "CONTACT",

      description:
        "Open the contact point and connect for creative work.",

      cameraPosition:
        new THREE.Vector3(
          1.7,
          3.8,
          3.2
        ),

      cameraTarget:
        new THREE.Vector3(
          -1.8,
          3.3,
          0.3
        ),

      section: "contact"

    }
  );


  scene.add(group);
}


/* =========================================================
   LAMP
========================================================= */

function makeLamp() {

  const group =
    new THREE.Group();


  const stem =
    cyl(
      0.055,
      1.55,
      mat(
        COLORS.metal,
        0.4,
        0.45
      )
    );

  stem.position.y =
    0.75;

  group.add(stem);


  const shade =
    new THREE.Mesh(

      new THREE.ConeGeometry(
        0.42,
        0.48,
        20,
        1,
        true
      ),

      mat(
        COLORS.cream,
        0.72
      )

    );


  shade.position.y =
    1.55;

  shade.rotation.x =
    Math.PI;

  group.add(shade);


  const bulb =
    sphere(
      0.12,
      mat(
        0xffc78c,
        0.25,
        0,
        0xffa85d,
        2.8
      )
    );

  bulb.position.y =
    1.43;

  group.add(bulb);


  const light =
    new THREE.PointLight(
      0xffa66a,
      2.2,
      5.2,
      2
    );

  light.position.set(
    0,
    1.2,
    0
  );

  group.add(light);


  group.position.set(
    2.9,
    3.2,
    -0.2
  );


  scene.add(group);
}


/* =========================================================
   CHARACTER
========================================================= */

function makeCharacter() {

  const group =
    new THREE.Group();


  const legs =
    mat(
      0x282c32,
      0.75
    );

  const skin =
    mat(
      0xc68e6d,
      0.75
    );

  const shirt =
    mat(
      0x55758c,
      0.78
    );


  const torso =
    roundedCube(
      1.15,
      1.45,
      0.72,
      shirt
    );

  torso.position.y =
    1.15;

  group.add(torso);


  for (
    const x of [-0.32, 0.32]
  ) {

    const leg =
      box(
        0.3,
        1,
        0.34,
        legs
      );

    leg.position.set(
      x,
      0,
      0
    );

    group.add(leg);
  }


  const head =
    sphere(
      0.75,
      skin,
      24
    );

  head.position.y =
    2.45;

  head.scale.set(
    1.02,
    1.08,
    0.95
  );

  group.add(head);


  const hair =
    sphere(
      0.77,
      mat(
        0x211d1a,
        0.9
      ),
      20
    );

  hair.position.set(
    0,
    2.8,
    -0.03
  );

  hair.scale.set(
    1,
    0.48,
    0.98
  );

  group.add(hair);


  const eyeMat =
    mat(
      0x181818,
      0.7
    );


  for (
    const x of [-0.22, 0.22]
  ) {

    const eye =
      sphere(
        0.07,
        eyeMat,
        12
      );

    eye.position.set(
      x,
      2.48,
      0.69
    );

    group.add(eye);
  }


  const mouth =
    new THREE.Mesh(

      new THREE.TorusGeometry(
        0.11,
        0.025,
        8,
        20,
        Math.PI
      ),

      mat(
        0x55352c,
        0.8
      )

    );

  mouth.position.set(
    0,
    2.28,
    0.68
  );

  mouth.rotation.z =
    Math.PI;

  group.add(mouth);


  group.position.set(
    5.2,
    0.4,
    -3.2
  );


  addInteractive(
    group,
    {

      key: "about",

      title: "ABOUT ADARSH",

      description:
        "Meet the owner of this slightly chaotic digital room.",

      cameraPosition:
        new THREE.Vector3(
          7.3,
          3.3,
          0.5
        ),

      cameraTarget:
        new THREE.Vector3(
          5.1,
          2.2,
          -3.1
        ),

      section: "about"

    }
  );


  animatedObjects.push({

    object: group,

    type: "character",

    phase: 1.6

  });


  scene.add(group);
}


/* =========================================================
   DECOR
========================================================= */

function makeDecor() {

  /* PLANT */

  const plant =
    new THREE.Group();


  const pot =
    cyl(
      0.42,
      0.55,
      mat(
        0x8b5541,
        0.8
      )
    );

  pot.position.y =
    0.28;

  plant.add(pot);


  for (
    let i = 0;
    i < 5;
    i++
  ) {

    const leaf =
      sphere(
        0.25,
        mat(
          0x496a4c,
          0.9
        ),
        12
      );

    leaf.scale.set(
      0.45,
      1.5,
      0.22
    );

    leaf.position.set(

      Math.cos(i * 1.25) * 0.25,

      0.75 +
        Math.sin(i) *
          0.15,

      Math.sin(i * 1.25) *
        0.2

    );

    plant.add(leaf);
  }


  plant.position.set(
    -4.1,
    0,
    -4.75
  );

  scene.add(plant);


  /* MUG */

  const mug =
    cyl(
      0.23,
      0.35,
      mat(
        0xd9d0c2,
        0.65
      )
    );

  mug.position.set(
    1.7,
    3.35,
    -0.25
  );

  scene.add(mug);


  /* WALL ART */

  const wallArt =
    box(
      2,
      1.2,
      0.08,
      mat(
        0x343130,
        0.85
      )
    );

  wallArt.position.set(
    3.9,
    4.9,
    -5.36
  );

  scene.add(wallArt);


  const artInner =
    box(
      1.55,
      0.78,
      0.03,
      mat(
        COLORS.orange,
        0.7,
        0,
        COLORS.orange,
        0.18
      )
    );

  artInner.position.set(
    3.9,
    4.9,
    -5.3
  );

  scene.add(artInner);
}


/* =========================================================
   PARTICLES
========================================================= */

function makeParticles() {

  const count = 180;

  const positions =
    new Float32Array(
      count * 3
    );


  for (
    let i = 0;
    i < count;
    i++
  ) {

    positions[i * 3] =
      THREE.MathUtils.randFloat(
        -8,
        8
      );

    positions[i * 3 + 1] =
      THREE.MathUtils.randFloat(
        0.5,
        7
      );

    positions[i * 3 + 2] =
      THREE.MathUtils.randFloat(
        -5.2,
        5
      );
  }


  const geometry =
    new THREE.BufferGeometry();


  geometry.setAttribute(
    "position",

    new THREE.BufferAttribute(
      positions,
      3
    )
  );


  const material =
    new THREE.PointsMaterial({

      color: 0xb8a99a,

      size: 0.025,

      transparent: true,

      opacity: 0.42,

      sizeAttenuation: true

    });


  const points =
    new THREE.Points(
      geometry,
      material
    );


  scene.add(points);


  animatedObjects.push({

    object: points,

    type: "particles",

    phase: 0

  });
}


/* =========================================================
   LIGHTING
========================================================= */

function setupLights() {

  const hemisphere =
    new THREE.HemisphereLight(
      0xd9c6ae,
      0x151515,
      1.25
    );

  scene.add(
    hemisphere
  );


  const key =
    new THREE.DirectionalLight(
      0xffdfc2,
      2.2
    );

  key.position.set(
    -4,
    8,
    5
  );

  key.castShadow = true;

  key.shadow.mapSize.set(
    1024,
    1024
  );

  key.shadow.camera.left =
    -8;

  key.shadow.camera.right =
    8;

  key.shadow.camera.top =
    8;

  key.shadow.camera.bottom =
    -8;

  scene.add(key);


  const warm =
    new THREE.PointLight(
      0xff8c55,
      1.8,
      12,
      2
    );

  warm.position.set(
    -2,
    4,
    -3
  );

  scene.add(warm);


  const cool =
    new THREE.PointLight(
      0x3e9dff,
      1.6,
      8,
      2
    );

  cool.position.set(
    -0.5,
    4.2,
    -0.5
  );

  scene.add(cool);
}


/* =========================================================
   BUILD ROOM
========================================================= */

function buildRoom() {

  makeFloor();

  makeWalls();

  makeDesk();

  makeMonitor();

  makeKeyboard();

  makeRobot();

  makeBookshelf();

  makeHeadphones();

  makePhone();

  makeLamp();

  makeCharacter();

  makeDecor();

  makeParticles();

  setupLights();
}


/* =========================================================
   CAMERA
========================================================= */

function setCameraDestination(
  position,
  target
) {

  cameraState.fromPosition.copy(
    camera.position
  );

  cameraState.fromTarget.copy(
    cameraState.target
  );

  cameraState.toPosition.copy(
    position
  );

  cameraState.toTarget.copy(
    target
  );

  cameraState.progress = 0;
}


function animateCamera(delta) {

  if (
    cameraState.progress <
    1
  ) {

    cameraState.progress =
      Math.min(
        1,
        cameraState.progress +
          delta * 1.6
      );


    const t =
      1 -
      Math.pow(
        1 -
          cameraState.progress,
        3
      );


    cameraState.position.lerpVectors(

      cameraState.fromPosition,

      cameraState.toPosition,

      t

    );


    cameraState.target.lerpVectors(

      cameraState.fromTarget,

      cameraState.toTarget,

      t
    );
  }
}


function updateCamera() {

  const basePosition =
    cameraState.position.clone();


  if (
    worldEntered &&
    !selectedEntry
  ) {

    const offset =
      new THREE.Vector3(

        targetYaw * 1.1,

        targetPitch * 0.45,

        targetYaw * -0.7

      );


    basePosition.add(
      offset
    );
  }


  camera.position.lerp(
    basePosition,
    0.08
  );


  camera.lookAt(
    cameraState.target
  );
}


/* =========================================================
   TOOLTIP
========================================================= */

function showTooltip(
  entry,
  x,
  y
) {

  tooltipTitle.textContent =
    entry.title;

  tooltipDescription.textContent =
    entry.description;


  tooltip.style.left =
    `${Math.min(
      window.innerWidth - 255,
      x + 18
    )}px`;


  tooltip.style.top =
    `${Math.min(
      window.innerHeight - 130,
      y + 18
    )}px`;


  tooltip.classList.add(
    "is-visible"
  );
}


function hideTooltip() {

  tooltip.classList.remove(
    "is-visible"
  );
}


/* =========================================================
   HOVER
========================================================= */

function findInteractiveEntry(
  object
) {

  let current =
    object;


  while (current) {

    if (
      current.userData &&
      current.userData.interactiveEntry
    ) {

      return current.userData
        .interactiveEntry;
    }

    if (
      current.userData &&
      current.userData.interactiveRoot
    ) {

      current =
        current.userData
          .interactiveRoot;

    } else {

      current =
        current.parent;
    }
  }


  return null;
}


function updateHover() {

  raycaster.setFromCamera(
    pointer,
    camera
  );


  const hits =
    raycaster.intersectObjects(
      interactiveObjects.map(
        (entry) =>
          entry.object
      ),
      true
    );


  const hit =
    hits[0];


  const entry =
    hit
      ? findInteractiveEntry(
          hit.object
        )
      : null;


  if (
    entry !== hoveredEntry
  ) {

    if (hoveredEntry) {

      hoveredEntry.object
        .scale.setScalar(1);
    }


    hoveredEntry =
      entry;


    if (hoveredEntry) {

      hoveredEntry.object
        .scale.setScalar(
          1.035
        );

      document.body.style.cursor =
        "pointer";


      showTooltip(
        hoveredEntry,
        lastPointer.x,
        lastPointer.y
      );

    } else {

      document.body.style.cursor =
        "default";

      hideTooltip();
    }

  } else if (entry) {

    showTooltip(
      entry,
      lastPointer.x,
      lastPointer.y
    );
  }
}


/* =========================================================
   PORTFOLIO CONTENT
========================================================= */

const projects = [

  {

    title: "Mindscape",

    description:
      "An AI-focused digital experience exploring memory, ideas and personal knowledge.",

    tech: [
      "AI",
      "Python",
      "Web"
    ],

    status:
      "EXPERIMENT"
  },


  {

    title: "Skill Exchange",

    description:
      "A social web concept for people to exchange useful skills through direct collaboration.",

    tech: [
      "HTML",
      "CSS",
      "JavaScript"
    ],

    status:
      "BUILDING"
  },


  {

    title: "3D Digital World",

    description:
      "This portfolio itself — a procedural Three.js room designed as an interactive identity.",

    tech: [
      "Three.js",
      "WebGL",
      "Creative Code"
    ],

    status:
      "LIVE"
  }

];


const sections = {

  about: {

    number: "01",

    kicker:
      "ABOUT ADARSH",

    title:
      "ABOUT",

    description:
      "Creative Developer / AI Developer / Digital Creator. I like taking technical ideas and turning them into unusual, interactive experiences.",

    body: `

      <div class="panel-list">

        <div class="panel-item">

          <strong>
            MY APPROACH
          </strong>

          <span>
            EXPERIMENT → BUILD → BREAK → IMPROVE
          </span>

        </div>

        <div class="panel-item">

          <strong>
            INTERESTS
          </strong>

          <span>
            AI · WEB · CREATIVE CODING · INTERACTIVE EXPERIENCES
          </span>

        </div>

      </div>

    `
  },


  projects: {

    number: "02",

    kicker:
      "SELECTED WORK",

    title:
      "PROJECTS",

    description:
      "AI experiments, web applications and interactive builds. Replace the placeholder data in the projects array with your real work.",

    body: `

      <div class="panel-list">

        ${projects.map(
          (project) => `

            <div class="panel-item">

              <strong>
                ${project.title}
              </strong>

              <span>
                ${project.status}
                ·
                ${project.tech.join(" · ")}
              </span>

              <p>
                ${project.description}
              </p>

            </div>

          `
        ).join("")}

      </div>

    `
  },


  ai: {

    number: "03",

    kicker:
      "EXPERIMENT LAB",

    title:
      "AI EXPERIMENTS",

    description:
      "A space for prototypes where AI meets practical tools, playful interfaces and weird ideas.",

    body: `

      <div class="panel-tags">

        <span class="panel-tag">
          PROMPTING
        </span>

        <span class="panel-tag">
          GENERATIVE AI
        </span>

        <span class="panel-tag">
          PYTHON
        </span>

        <span class="panel-tag">
          AUTOMATION
        </span>

        <span class="panel-tag">
          PROTOTYPING
        </span>

      </div>

    `
  },


  skills: {

    number: "04",

    kicker:
      "CURRENT TOOLKIT",

    title:
      "SKILLS",

    description:
      "The tools are a means, not the identity. I use whatever helps turn an idea into a working experience.",

    body: `

      <div class="panel-tags">

        <span class="panel-tag">
          JAVASCRIPT
        </span>

        <span class="panel-tag">
          THREE.JS
        </span>

        <span class="panel-tag">
          HTML/CSS
        </span>

        <span class="panel-tag">
          PYTHON
        </span>

        <span class="panel-tag">
          AI TOOLS
        </span>

        <span class="panel-tag">
          CREATIVE CODING
        </span>

        <span class="panel-tag">
          UI/UX
        </span>

      </div>

    `
  },


  experience: {

    number: "05",

    kicker:
      "HOW I WORK",

    title:
      "EXPERIENCE",

    description:
      "Hands-on project building, experimentation and learning by making.",

    body: `

      <div class="panel-list">

        <div class="panel-item">

          <strong>
            BUILDING
          </strong>

          <span>
            PERSONAL PROJECTS · PROTOTYPES · EXPERIMENTS
          </span>

        </div>

        <div class="panel-item">

          <strong>
            LEARNING
          </strong>

          <span>
            NEW TECHNOLOGIES THROUGH REAL BUILDS
          </span>

        </div>

      </div>

    `
  },


  contact: {

    number: "06",

    kicker:
      "LET'S MAKE SOMETHING",

    title:
      "CONTACT",

    description:
      "The phone is your contact point. Replace the placeholder information below with your real contact details.",

    body: `

      <div class="panel-list">

        <div class="panel-item">

          <strong>
            EMAIL
          </strong>

          <span>
            YOUR-EMAIL@EXAMPLE.COM
          </span>

        </div>

        <div class="panel-item">

          <strong>
            GITHUB
          </strong>

          <span>
            GITHUB.COM/YOUR-USERNAME
          </span>

        </div>

        <div class="panel-item">

          <strong>
            LINKEDIN
          </strong>

          <span>
            LINKEDIN.COM/IN/YOUR-PROFILE
          </span>

        </div>

      </div>

    `
  },


  focus: {

    number: "07",

    kicker:
      "CREATIVE PROCESS",

    title:
      "FOCUS MODE",

    description:
      "Headphones on. Notifications off. Build mode activated.",

    body: `

      <div class="panel-tags">

        <span class="panel-tag">
          DEEP WORK
        </span>

        <span class="panel-tag">
          MUSIC
        </span>

        <span class="panel-tag">
          PROTOTYPE
        </span>

        <span class="panel-tag">
          ITERATE
        </span>

      </div>

    `
  }

};


/* =========================================================
   PANEL
========================================================= */

function populatePanel(
  entry
) {

  const content =
    sections[
      entry.section
    ] ||
    sections.about;


  panelNumber.textContent =
    content.number;

  panelKicker.textContent =
    content.kicker;

  panelTitle.textContent =
    content.title;

  panelDescription.textContent =
    content.description;

  panelBody.innerHTML =
    content.body;
}


function openPanel(
  entry
) {

  selectedEntry =
    entry;


  populatePanel(
    entry
  );


  hideTooltip();


  setCameraDestination(

    entry.cameraPosition,

    entry.cameraTarget

  );


  infoPanel.classList.add(
    "is-open"
  );


  infoPanel.setAttribute(
    "aria-hidden",
    "false"
  );
}


function closePanel() {

  selectedEntry =
    null;


  infoPanel.classList.remove(
    "is-open"
  );


  infoPanel.setAttribute(
    "aria-hidden",
    "true"
  );


  setCameraDestination(

    roomCamera.position,

    roomCamera.target

  );
}


/* =========================================================
   ENTER WORLD
========================================================= */

function enterWorld() {

  if (worldEntered) {
    return;
  }


  worldEntered =
    true;


  introUI.classList.add(
    "is-exiting"
  );


  worldHud.classList.add(
    "is-visible"
  );


  setCameraDestination(

    roomCamera.position,

    roomCamera.target

  );


  if (
    window.innerWidth < 700
  ) {

    mobileHint.classList.add(
      "show"
    );
  }


  setTimeout(
    () => {

      introUI.style.display =
        "none";

    },

    850
  );
}


/* =========================================================
   POINTER
========================================================= */

function pointerToNDC(
  clientX,
  clientY
) {

  pointer.x =
    (clientX /
      window.innerWidth) *
      2 -
    1;

  pointer.y =
    -(clientY /
      window.innerHeight) *
      2 +
    1;
}


function handlePointerDown(
  event
) {

  pointerDown =
    true;

  dragged =
    false;

  lastPointer = {

    x: event.clientX,

    y: event.clientY

  };
}


function handlePointerMove(
  event
) {

  const dx =
    event.clientX -
    lastPointer.x;

  const dy =
    event.clientY -
    lastPointer.y;


  if (
    pointerDown &&
    Math.abs(dx) +
      Math.abs(dy) >
      2
  ) {

    dragged =
      true;


    targetYaw =
      THREE.MathUtils.clamp(

        targetYaw -
          dx *
            0.002,

        -0.65,

        0.65

      );


    targetPitch =
      THREE.MathUtils.clamp(

        targetPitch +
          dy *
            0.0016,

        -0.28,

        0.28

      );
  }


  lastPointer = {

    x: event.clientX,

    y: event.clientY

  };


  pointerToNDC(

    event.clientX,

    event.clientY

  );


  if (
    worldEntered &&
    !selectedEntry
  ) {

    updateHover();
  }
}


function handlePointerUp(
  event
) {

  if (!pointerDown) {
    return;
  }


  pointerDown =
    false;


  pointerToNDC(

    event.clientX,

    event.clientY

  );


  if (
    !dragged &&
    worldEntered &&
    !selectedEntry
  ) {

    raycaster.setFromCamera(
      pointer,
      camera
    );


    const hits =
      raycaster.intersectObjects(

        interactiveObjects.map(
          (entry) =>
            entry.object
        ),

        true

      );


    const hit =
      hits[0];


    if (!hit) {
      return;
    }


    const entry =
      findInteractiveEntry(
        hit.object
      );


    if (entry) {

      openPanel(
        entry
      );
    }
  }
}


/* =========================================================
   EVENTS
========================================================= */

enterButton.addEventListener(
  "click",
  enterWorld
);


closePanelButton.addEventListener(
  "click",
  closePanel
);


backRoomButton.addEventListener(
  "click",
  closePanel
);


resetButton.addEventListener(
  "click",
  closePanel
);


window.addEventListener(
  "keydown",
  (event) => {

    if (
      event.key === "Escape"
    ) {

      if (
        infoPanel.classList.contains(
          "is-open"
        )
      ) {

        closePanel();

      } else if (
        !worldEntered
      ) {

        enterWorld();
      }
    }


    if (
      (
        event.key === "Enter" ||
        event.key === " "
      ) &&
      document.activeElement ===
        enterButton
    ) {

      event.preventDefault();

      enterWorld();
    }

  }
);


sceneCanvas.addEventListener(
  "pointerdown",
  handlePointerDown
);


sceneCanvas.addEventListener(
  "pointermove",
  handlePointerMove
);


sceneCanvas.addEventListener(
  "pointerup",
  handlePointerUp
);


sceneCanvas.addEventListener(
  "pointercancel",
  () => {

    pointerDown =
      false;

  }
);


sceneCanvas.addEventListener(
  "pointerleave",
  () => {

    pointerDown =
      false;

    if (!selectedEntry) {

      hideTooltip();
    }

  }
);


window.addEventListener(
  "resize",
  handleResize
);


/* =========================================================
   RESIZE
========================================================= */

function handleResize() {

  const width =
    window.innerWidth;

  const height =
    window.innerHeight;


  camera.aspect =
    width / height;


  camera.updateProjectionMatrix();


  renderer.setPixelRatio(

    Math.min(

      window.devicePixelRatio,

      width < 700
        ? 1.35
        : 1.75

    )

  );


  renderer.setSize(
    width,
    height,
    false
  );
}


/* =========================================================
   BUILD
========================================================= */

buildRoom();


camera.position.copy(
  roomCamera.position
);


cameraState.position.copy(
  roomCamera.position
);


cameraState.target.copy(
  roomCamera.target
);


/* =========================================================
   LOADING
========================================================= */

let loadingValue =
  0;


const loadingTimer =
  setInterval(
    () => {

      loadingValue +=
        Math.random() *
          15 +
        7;


      if (
        loadingValue >=
        100
      ) {

        loadingValue =
          100;


        clearInterval(
          loadingTimer
        );


        loadingProgress.style.width =
          "100%";


        setTimeout(
          () => {

            loadingScreen.classList.add(
              "is-hidden"
            );

          },

          350
        );
      }


      loadingProgress.style.width =
        `${loadingValue}%`;

    },

    110
  );


/* =========================================================
   ANIMATION LOOP
========================================================= */

function animate() {

  requestAnimationFrame(
    animate
  );


  const delta =
    Math.min(
      clock.getDelta(),
      0.05
    );


  const elapsed =
    clock.elapsedTime;


  /* CAMERA LOOK */

  targetYaw =
    THREE.MathUtils.lerp(
      targetYaw,
      0,
      delta * 0.65
    );


  targetPitch =
    THREE.MathUtils.lerp(
      targetPitch,
      0,
      delta * 0.65
    );


  /* OBJECT ANIMATIONS */

  animatedObjects.forEach(
    (item) => {

      if (
        item.type ===
        "robot"
      ) {

        item.object.position.y +=
          Math.sin(
            elapsed *
              1.6 +
              item.phase
          ) *
          0.0008;


        item.object.rotation.y =
          Math.sin(
            elapsed *
              0.65 +
              item.phase
          ) *
          0.035;

      }


      else if (
        item.type ===
        "character"
      ) {

        item.object.rotation.y =
          -0.5 +
          Math.sin(
            elapsed *
              0.45 +
              item.phase
          ) *
          0.025;

      }


      else if (
        item.type ===
        "particles"
      ) {

        item.object.rotation.y =
          elapsed *
          0.012;

      }

    }
  );


  /* HOVER ANIMATION */

  if (
    hoveredEntry &&
    hoveredEntry !==
      selectedEntry
  ) {

    const scale =
      1.035 +
      Math.sin(
        elapsed * 5
      ) *
      0.006;


    hoveredEntry.object
      .scale.setScalar(
        scale
      );
  }


  animateCamera(
    delta
  );


  updateCamera();


  renderer.render(
    scene,
    camera
  );
}


animate();