/* ==========================================================================
   latent-scene.js: "Latent Space, A Visual Representation of Intelligence"

   What you see, left to right:
     four panes      real activations of each layer of a small network
                     (data from latent-data.js, made by tools/generate_visuals.py)
     curved paths    how points travel from one layer's view to the next
     floor network   the network's strongest weights, with signals passing through
     moving cloud    follows the data from raw input to learned representation

   Needs window.THREE and window.LATENT_DATA. Creates window.createLatentScene().
   ========================================================================== */
(function () {
  "use strict";

  var CLASS_COLORS = [0x2f4a73, 0x7096c6, 0xa9b1bd]; // deep slate, muted blue, silver
  var BACKGROUND = 0xf7f8f6;
  var SPACING = 2.3;               // distance between panes
  var PANE = 2.36;                 // pane size
  var RISE = 0.21;                 // each pane sits a little higher than the last
  var SPREAD = PANE * 0.43;        // how far points reach from a pane's centre
  var AZIMUTH = (41 * Math.PI) / 180;
  var ELEVATION = (18 * Math.PI) / 180;
  var DEGREE = Math.PI / 180;

  // Auto-play timing in seconds
  var HOLD_START = 1.4, TRAVEL = 7.2, HOLD_END = 3.2, FADE = 0.7;
  var CYCLE = HOLD_START + TRAVEL + HOLD_END + FADE;
  var INTRO = 2.4;

  function clamp(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function easeOut(v) { return 1 - Math.pow(1 - clamp(v), 3); }
  function easeInOut(v) { return v < 0.5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2; }
  function easeInOutInverse(v) { return v < 0.5 ? Math.cbrt(v / 4) : 1 - Math.cbrt(2 * (1 - v)) / 2; }

  window.createLatentScene = function (options) {
    var THREE = window.THREE;
    var data = window.LATENT_DATA;
    var mount = options.mount;
    var still = Boolean(options.still);               // single frame, used for the static image
    var reducedMotion = Boolean(options.reducedMotion);
    var onProgress = options.onProgress || function () {};
    var onPlayChange = options.onPlayChange || function () {};

    var LAYERS = data.layers.length;
    var COUNT = data.labels.length;

    /* ---------- renderer, camera, light ---------- */
    var renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: still });
    renderer.setPixelRatio(options.pixelRatio || Math.min(window.devicePixelRatio || 1, 1.75));
    renderer.setClearColor(0x000000, 0);
    var canvas = renderer.domElement;
    canvas.setAttribute("aria-hidden", "true");
    mount.appendChild(canvas);

    var scene = new THREE.Scene();
    scene.fog = new THREE.Fog(BACKGROUND, 20, 48);
    var camera = new THREE.PerspectiveCamera(22, 1.25, 0.5, 200);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x9eabbf, 2.5));
    var key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(5, 8, 6);
    scene.add(key);
    var rig = new THREE.Group();
    scene.add(rig);

    /* ---------- helpers ---------- */
    var dummy = new THREE.Object3D();
    var tint = new THREE.Color();
    function place(mesh, index, position, size) {
      dummy.position.copy(position);
      dummy.scale.setScalar(Math.max(size, 0.00001));
      dummy.updateMatrix();
      mesh.setMatrixAt(index, dummy.matrix);
    }
    function canvasTexture(size, paint) {
      var surface = document.createElement("canvas");
      surface.width = surface.height = size;
      paint(surface.getContext("2d"), size);
      var texture = new THREE.CanvasTexture(surface);
      texture.colorSpace = THREE.SRGBColorSpace;
      return texture;
    }
    function lineMaterial(color, opacity, extra) {
      var settings = { color: color, transparent: true, opacity: opacity, depthWrite: false };
      for (var name in extra) settings[name] = extra[name];
      var material = new THREE.LineBasicMaterial(settings);
      material.userData.opacity = opacity;
      return material;
    }
    function roundedSquare(size, radius) {
      var h = size / 2;
      var shape = new THREE.Shape();
      shape.moveTo(-h + radius, -h);
      shape.lineTo(h - radius, -h);
      shape.quadraticCurveTo(h, -h, h, -h + radius);
      shape.lineTo(h, h - radius);
      shape.quadraticCurveTo(h, h, h - radius, h);
      shape.lineTo(-h + radius, h);
      shape.quadraticCurveTo(-h, h, -h, h - radius);
      shape.lineTo(-h, -h + radius);
      shape.quadraticCurveTo(-h, -h, -h + radius, -h);
      return shape;
    }

    var centres = [];
    for (var i = 0; i < LAYERS; i++) {
      var offset = i - (LAYERS - 1) / 2;
      centres.push(new THREE.Vector3(offset * SPACING, offset * RISE, 0));
    }
    // On a pane, u runs toward -z (screen right) and v runs up
    var positions = centres.map(function (centre, layer) {
      var flat = data.layers[layer];
      var list = [];
      for (var k = 0; k < COUNT; k++) {
        list.push(new THREE.Vector3(centre.x + 0.02, centre.y + flat[2 * k + 1] * SPREAD, centre.z - flat[2 * k] * SPREAD));
      }
      return list;
    });
    function floorY(layer) { return centres[Math.min(layer, LAYERS - 1)].y - PANE / 2 - 0.5; }

    /* ---------- translucent panes with a faint grid and soft shadow ---------- */
    var sheen = canvasTexture(256, function (g, s) {
      var gradient = g.createLinearGradient(0, s, s, 0);
      gradient.addColorStop(0, "rgba(150,170,198,0.28)");
      gradient.addColorStop(0.42, "rgba(255,255,255,0.00)");
      gradient.addColorStop(0.6, "rgba(255,255,255,0.80)");
      gradient.addColorStop(0.68, "rgba(255,255,255,0.08)");
      gradient.addColorStop(1, "rgba(255,255,255,0.45)");
      g.fillStyle = gradient;
      g.fillRect(0, 0, s, s);
    });
    var shadow = canvasTexture(128, function (g, s) {
      var gradient = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      gradient.addColorStop(0, "rgba(48,66,98,0.26)");
      gradient.addColorStop(0.55, "rgba(48,66,98,0.09)");
      gradient.addColorStop(1, "rgba(48,66,98,0)");
      g.fillStyle = gradient;
      g.fillRect(0, 0, s, s);
    });

    var paneShape = roundedSquare(PANE, 0.1);
    var paneGeometry = new THREE.ShapeGeometry(paneShape, 8);
    var uv = paneGeometry.attributes.uv;
    for (var n = 0; n < uv.count; n++) uv.setXY(n, uv.getX(n) / PANE + 0.5, uv.getY(n) / PANE + 0.5);
    var outlineGeometry = new THREE.BufferGeometry().setFromPoints(
      paneShape.getPoints(10).map(function (p) { return new THREE.Vector3(p.x, p.y, 0); })
    );
    var gridPoints = [];
    [-0.5, 0, 0.5].forEach(function (f) {
      var a = f * PANE * 0.66, b = PANE * 0.46;
      gridPoints.push(new THREE.Vector3(a, -b, 0), new THREE.Vector3(a, b, 0), new THREE.Vector3(-b, a, 0), new THREE.Vector3(b, a, 0));
    });
    var gridGeometry = new THREE.BufferGeometry().setFromPoints(gridPoints);

    var panes = centres.map(function (centre) {
      var group = new THREE.Group();
      group.position.copy(centre);
      group.rotation.y = Math.PI / 2;
      function surface(settings) {
        settings.transparent = true;
        settings.depthWrite = false;
        settings.side = THREE.DoubleSide;
        var material = new THREE.MeshBasicMaterial(settings);
        material.userData.opacity = material.opacity;
        return material;
      }
      var fill = new THREE.Mesh(paneGeometry, surface({ color: 0xffffff, opacity: 0.36 }));
      var gloss = new THREE.Mesh(paneGeometry, surface({ map: sheen, opacity: 0.5 }));
      gloss.position.z = 0.003;
      var outline = new THREE.LineLoop(outlineGeometry, lineMaterial(0x9fafc7, 0.85));
      var grid = new THREE.LineSegments(gridGeometry, lineMaterial(0xb9c4d4, 0.4));
      group.add(fill, gloss, outline, grid);
      group.userData.materials = [fill.material, gloss.material, outline.material, grid.material];
      rig.add(group);

      var ground = new THREE.Mesh(
        new THREE.PlaneGeometry(1.35, PANE * 1.3),
        new THREE.MeshBasicMaterial({ map: shadow, transparent: true, depthWrite: false })
      );
      ground.rotation.x = -Math.PI / 2;
      ground.position.set(centre.x, centre.y - PANE / 2 - 0.52, 0);
      rig.add(ground);
      return group;
    });

    /* ---------- the data points on every pane ---------- */
    var sphere = new THREE.IcosahedronGeometry(1, 1);
    var pointMaterial = new THREE.MeshStandardMaterial({ roughness: 0.48, metalness: 0.08 });
    function pointCloud() {
      var mesh = new THREE.InstancedMesh(sphere, pointMaterial, COUNT);
      for (var k = 0; k < COUNT; k++) mesh.setColorAt(k, tint.setHex(CLASS_COLORS[data.labels[k]]));
      mesh.frustumCulled = false;
      rig.add(mesh);
      return mesh;
    }
    var layerClouds = centres.map(pointCloud);
    var delays = [];
    for (var d = 0; d < COUNT; d++) delays.push(((d * 37) % 101) / 101);

    function setLayerPoints(elapsed) {
      layerClouds.forEach(function (mesh, layer) {
        for (var k = 0; k < COUNT; k++) {
          var grow = easeOut((elapsed - 0.25 - layer * 0.2 - delays[k] * 0.5) / 0.6);
          place(mesh, k, positions[layer][k], 0.029 * grow);
        }
        mesh.instanceMatrix.needsUpdate = true;
      });
    }

    /* ---------- trajectories ---------- */
    var curves = [];
    for (var p = 0; p < COUNT; p++) {
      curves.push(new THREE.CatmullRomCurve3(positions.map(function (layer) { return layer[p]; }), false, "centripetal"));
    }
    var pathMaterials = [];
    CLASS_COLORS.forEach(function (color, label) {
      var faint = lineMaterial(color, 0.12);
      var bold = lineMaterial(label === 2 ? 0x8791a1 : color, 0.85);
      pathMaterials.push(faint, bold);

      var members = [];
      data.labels.forEach(function (l, k) { if (l === label) members.push(k); });
      for (var m = 3; m < members.length; m += 7) {
        rig.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(curves[members[m]].getPoints(48)), faint));
      }

      // the average route of each class, ending in an arrow (a vector trajectory)
      var means = positions.map(function (layer) {
        var sum = new THREE.Vector3();
        members.forEach(function (k) { sum.add(layer[k]); });
        return sum.divideScalar(members.length);
      });
      means.push(means[LAYERS - 1].clone().add(new THREE.Vector3(SPACING * 0.36, 0.04, 0)));
      var route = new THREE.CatmullRomCurve3(means, false, "centripetal");
      rig.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(route.getPoints(90)), bold));

      var head = new THREE.Mesh(
        new THREE.ConeGeometry(0.052, 0.17, 14),
        new THREE.MeshStandardMaterial({ color: label === 2 ? 0x8791a1 : color, roughness: 0.5 })
      );
      head.position.copy(route.getPoint(1));
      head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), route.getTangent(1).normalize());
      head.userData.isArrow = true;
      rig.add(head);
    });

    /* ---------- the network on the floor ---------- */
    var arch = data.architecture;
    var columns = arch.map(function (size, column) {
      var x = column < LAYERS ? centres[column].x : centres[LAYERS - 1].x + SPACING * 0.62;
      var spread = size > 8 ? PANE * 0.92 : 0.36 * (size - 1);
      var nodes = [];
      for (var node = 0; node < size; node++) {
        nodes.push(new THREE.Vector3(x, floorY(column), spread / 2 - (spread * node) / Math.max(size - 1, 1)));
      }
      return nodes;
    });

    var edgeVertices = [], edgeColors = [];
    var weak = new THREE.Color(0xdbe0e8), strong = new THREE.Color(0x46648e);
    data.edges.forEach(function (edges, layer) {
      edges.forEach(function (edge) {
        var a = columns[layer][edge[0]], b = columns[layer + 1][edge[1]];
        edgeVertices.push(a.x, a.y, a.z, b.x, b.y, b.z);
        tint.copy(weak).lerp(strong, Math.pow(Math.abs(edge[2]), 2.1));
        edgeColors.push(tint.r, tint.g, tint.b, tint.r, tint.g, tint.b);
      });
    });
    var edgeGeometry = new THREE.BufferGeometry();
    edgeGeometry.setAttribute("position", new THREE.Float32BufferAttribute(edgeVertices, 3));
    edgeGeometry.setAttribute("color", new THREE.Float32BufferAttribute(edgeColors, 3));
    var edgeMaterial = lineMaterial(0xffffff, 0.46, { vertexColors: true });
    rig.add(new THREE.LineSegments(edgeGeometry, edgeMaterial));

    var nodeTotal = arch.reduce(function (sum, size) { return sum + size; }, 0);
    var nodeMesh = new THREE.InstancedMesh(sphere, new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.1 }), nodeTotal);
    var nodeIndex = 0;
    columns.forEach(function (nodes, column) {
      var isOutput = column === columns.length - 1;
      nodes.forEach(function (position, node) {
        place(nodeMesh, nodeIndex, position, isOutput ? 0.075 : 0.031);
        nodeMesh.setColorAt(nodeIndex, tint.setHex(isOutput ? CLASS_COLORS[node] : 0x9aabc6));
        nodeIndex++;
      });
    });
    rig.add(nodeMesh);

    // signals travelling forward along real connections
    var SIGNALS = still || reducedMotion ? 0 : 16;
    var signalMesh = new THREE.InstancedMesh(sphere, new THREE.MeshBasicMaterial({ color: 0x46648e }), Math.max(SIGNALS, 1));
    signalMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    signalMesh.frustumCulled = false;
    signalMesh.visible = false;
    rig.add(signalMesh);
    var signals = [];
    function pickEdge(layer, source) {
      var options_ = data.edges[layer].filter(function (edge) { return source === null || edge[0] === source; });
      if (!options_.length) return null;
      return options_[Math.floor(Math.random() * options_.length)];
    }
    for (var s = 0; s < SIGNALS; s++) {
      var startLayer = s % data.edges.length;
      signals.push({ layer: startLayer, edge: pickEdge(startLayer, null), progress: Math.random() });
    }
    var signalPosition = new THREE.Vector3();
    function updateSignals(dt) {
      signals.forEach(function (signal, index) {
        signal.progress += dt * 0.55;
        if (signal.progress >= 1) {
          signal.progress -= 1;
          var next = signal.layer + 1;
          var edge = next < data.edges.length ? pickEdge(next, signal.edge[1]) : null;
          signal.layer = edge ? next : 0;
          signal.edge = edge || pickEdge(0, null);
        }
        signalPosition.lerpVectors(columns[signal.layer][signal.edge[0]], columns[signal.layer + 1][signal.edge[1]], signal.progress);
        place(signalMesh, index, signalPosition, 0.024);
      });
      signalMesh.instanceMatrix.needsUpdate = true;
    }

    /* ---------- the moving cloud and its frame ---------- */
    var traveller = pointCloud();
    traveller.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    var scanner = new THREE.Group();
    scanner.rotation.y = Math.PI / 2;
    var scannerEdge = new THREE.LineLoop(outlineGeometry, lineMaterial(0x46648e, 0.75));
    var scannerFill = new THREE.Mesh(
      paneGeometry,
      new THREE.MeshBasicMaterial({ color: 0x7895bc, transparent: true, opacity: 0.07, depthWrite: false, side: THREE.DoubleSide })
    );
    scanner.add(scannerEdge, scannerFill);
    rig.add(scanner);

    var travelPosition = new THREE.Vector3();
    function setTraveller(t, amount) {
      for (var k = 0; k < COUNT; k++) {
        curves[k].getPoint(t, travelPosition);
        travelPosition.x += 0.035;
        place(traveller, k, travelPosition, 0.041 * amount);
      }
      traveller.instanceMatrix.needsUpdate = true;
      traveller.visible = amount > 0.001;
      var along = t * (LAYERS - 1);
      var from = Math.min(Math.floor(along), LAYERS - 2);
      scanner.position.lerpVectors(centres[from], centres[from + 1], along - from);
      scanner.visible = amount > 0.001;
      scannerEdge.material.opacity = 0.75 * amount;
      scannerFill.material.opacity = 0.07 * amount;
    }

    /* ---------- framing: fit everything into the current box ---------- */
    var framePoints = [];
    centres.forEach(function (c) {
      [-1, 1].forEach(function (a) {
        [-1, 1].forEach(function (b) { framePoints.push(new THREE.Vector3(c.x, c.y + (a * PANE) / 2, (b * PANE) / 2)); });
      });
    });
    columns.forEach(function (nodes) { framePoints.push(nodes[0], nodes[nodes.length - 1]); });

    var target = new THREE.Vector3();
    var distance = 24;
    function aim(azimuth, elevation) {
      camera.position.set(
        target.x + distance * Math.cos(elevation) * Math.sin(azimuth),
        target.y + distance * Math.sin(elevation),
        target.z + distance * Math.cos(elevation) * Math.cos(azimuth)
      );
      camera.lookAt(target);
    }
    function fit() {
      var width = mount.clientWidth, height = mount.clientHeight;
      if (!width || !height) return;
      renderer.setSize(width, height, false);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();

      var projected = new THREE.Vector3(), right = new THREE.Vector3(), up = new THREE.Vector3();
      target.set(0, -0.2, 0);
      distance = 24;
      for (var pass = 0; pass < 6; pass++) {
        aim(AZIMUTH, ELEVATION);
        camera.updateMatrixWorld();
        var minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
        for (var q = 0; q < framePoints.length; q++) {
          projected.copy(framePoints[q]).project(camera);
          minX = Math.min(minX, projected.x); maxX = Math.max(maxX, projected.x);
          minY = Math.min(minY, projected.y); maxY = Math.max(maxY, projected.y);
        }
        var halfHeight = distance * Math.tan((camera.fov * DEGREE) / 2);
        right.setFromMatrixColumn(camera.matrixWorld, 0);
        up.setFromMatrixColumn(camera.matrixWorld, 1);
        target.addScaledVector(right, ((minX + maxX) / 2) * halfHeight * camera.aspect);
        target.addScaledVector(up, ((minY + maxY) / 2) * halfHeight);
        distance *= Math.max(maxX - minX, maxY - minY) / 2 / 0.93;
      }
      scene.fog.near = distance - 1;
      scene.fog.far = distance + 22;
    }

    /* ---------- animation state ---------- */
    var elapsed = still || reducedMotion ? INTRO + 1 : 0;   // intro clock
    var drift = 0;                                           // ambient motion clock
    var cycle = 0;                                           // auto-play clock
    var progress = 0;                                        // 0 raw input, 1 representation
    var amount = 0;                                          // visibility of the moving cloud
    var playing = !still && !reducedMotion;
    var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    var visible = true;
    var frame = 0;
    var last = 0;
    var introApplied = false;

    function applyIntro() {
      panes.forEach(function (pane, layer) {
        var k = easeOut((elapsed - layer * 0.2) / 0.9);
        pane.scale.setScalar(0.9 + 0.1 * k);
        pane.userData.materials.forEach(function (m) { m.opacity = m.userData.opacity * k; });
      });
      var late = easeOut((elapsed - 1.1) / 1.1);
      pathMaterials.forEach(function (m) { m.opacity = m.userData.opacity * late; });
      edgeMaterial.opacity = edgeMaterial.userData.opacity * late;
      rig.children.forEach(function (child) {
        if (child.userData.isArrow) child.scale.setScalar(Math.max(late, 0.001));
      });
      setLayerPoints(elapsed);
    }

    function autoPlay(dt) {
      cycle = (cycle + dt) % CYCLE;
      if (cycle < HOLD_START) {
        progress = 0;
        amount = clamp(cycle / FADE);
      } else if (cycle < HOLD_START + TRAVEL) {
        // ease through each layer in turn, so the data pauses briefly at every pane
        var step = ((cycle - HOLD_START) / TRAVEL) * (LAYERS - 1);
        var segment = Math.min(Math.floor(step), LAYERS - 2);
        progress = (segment + easeInOut(step - segment)) / (LAYERS - 1);
        amount = 1;
      } else if (cycle < HOLD_START + TRAVEL + HOLD_END) {
        progress = 1;
        amount = 1;
      } else {
        progress = 1;
        amount = 1 - clamp((cycle - HOLD_START - TRAVEL - HOLD_END) / FADE);
      }
      onProgress(progress);
    }

    function draw() {
      var sway = Math.sin(drift * ((Math.PI * 2) / 28)) * 4.5 * DEGREE;
      rig.position.y = Math.sin(drift * 0.55) * 0.045;
      aim(AZIMUTH + sway + pointer.x * 5 * DEGREE, ELEVATION + pointer.y * 3 * DEGREE);
      setTraveller(progress, amount);
      renderer.render(scene, camera);
    }

    function pointerSettled() {
      return Math.abs(pointer.tx - pointer.x) < 0.002 && Math.abs(pointer.ty - pointer.y) < 0.002;
    }

    function tick(now) {
      frame = 0;
      var dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016;
      last = now;

      if (elapsed < INTRO) {
        elapsed += dt;
        applyIntro();
      } else if (!introApplied) {
        introApplied = true;
        applyIntro();
      }
      if (playing) {
        drift += dt;
        if (elapsed >= INTRO) autoPlay(dt);
        signalMesh.visible = elapsed > 1.4;
        updateSignals(dt);
      }
      pointer.x += (pointer.tx - pointer.x) * 0.045;
      pointer.y += (pointer.ty - pointer.y) * 0.045;
      draw();

      if (visible && !document.hidden && (playing || elapsed < INTRO || !pointerSettled())) schedule();
      else last = 0;
    }
    function schedule() {
      if (!frame && !still) frame = window.requestAnimationFrame(tick);
    }

    /* ---------- events ---------- */
    function onPointerMove(event) {
      if (reducedMotion || event.pointerType === "touch") return;
      pointer.tx = (event.clientX / window.innerWidth) * 2 - 1;
      pointer.ty = (event.clientY / window.innerHeight) * 2 - 1;
      if (visible) schedule();
    }
    function onVisibility() { if (!document.hidden && visible) schedule(); }
    function onContextLost(event) {
      event.preventDefault();
      if (options.onError) options.onError();
    }

    var resizeObserver = null, viewObserver = null;
    if (!still) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.addEventListener("visibilitychange", onVisibility);
      canvas.addEventListener("webglcontextlost", onContextLost);
      if ("ResizeObserver" in window) {
        resizeObserver = new ResizeObserver(function () { fit(); draw(); });
        resizeObserver.observe(mount);
      }
      if ("IntersectionObserver" in window) {
        viewObserver = new IntersectionObserver(function (entries) {
          visible = entries[0].isIntersecting;
          if (visible) schedule();
        });
        viewObserver.observe(mount);
      }
    }

    /* ---------- first frame ---------- */
    fit();
    applyIntro();
    draw();
    canvas.classList.add("is-ready");
    onPlayChange(playing);
    schedule();

    return {
      /** Move the data to a point between raw input (0) and representation (1). */
      scrub: function (value) {
        if (playing) {
          playing = false;
          onPlayChange(false);
        }
        signalMesh.visible = false;
        progress = clamp(value);
        amount = 1;
        draw();
      },
      toggle: function () {
        playing = !playing;
        if (playing) {
          // resume from where the cloud is now
          var along = progress * (LAYERS - 1);
          var segment = Math.min(Math.floor(along), LAYERS - 2);
          var local = easeInOutInverse(clamp(along - segment));
          cycle = progress >= 1 ? HOLD_START + TRAVEL : HOLD_START + (TRAVEL * (segment + local)) / (LAYERS - 1);
          schedule();
        }
        onPlayChange(playing);
        return playing;
      },
      dispose: function () {
        if (frame) window.cancelAnimationFrame(frame);
        frame = 0;
        visible = false;
        window.removeEventListener("pointermove", onPointerMove);
        document.removeEventListener("visibilitychange", onVisibility);
        canvas.removeEventListener("webglcontextlost", onContextLost);
        if (resizeObserver) resizeObserver.disconnect();
        if (viewObserver) viewObserver.disconnect();
        renderer.dispose();
        canvas.remove();
      }
    };
  };
})();
