(function () {
  "use strict";

  const WORLD_WIDTH = 1000;
  const WORLD_HEIGHT = 640;
  const EYE = [0, 650, 840];
  const CENTER = [0, 0, 80];
  const UP = [0, 1, 0];
  const FOV = 48 * Math.PI / 180;

  function subtract(a, b) {
    return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
  }

  function dot(a, b) {
    return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  }

  function cross(a, b) {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
  }

  function normalize(vector) {
    const length = Math.hypot(vector[0], vector[1], vector[2]) || 1;
    return [vector[0] / length, vector[1] / length, vector[2] / length];
  }

  function perspective(aspect) {
    const near = 1;
    const far = 3000;
    const f = 1 / Math.tan(FOV / 2);
    const output = new Float32Array(16);
    output[0] = f / aspect;
    output[5] = f;
    output[10] = (far + near) / (near - far);
    output[11] = -1;
    output[14] = 2 * far * near / (near - far);
    return output;
  }

  function lookAt() {
    const z = normalize(subtract(EYE, CENTER));
    const x = normalize(cross(UP, z));
    const y = cross(z, x);
    return new Float32Array([
      x[0], y[0], z[0], 0,
      x[1], y[1], z[1], 0,
      x[2], y[2], z[2], 0,
      -dot(x, EYE), -dot(y, EYE), -dot(z, EYE), 1
    ]);
  }

  function multiply(a, b) {
    const output = new Float32Array(16);
    for (let column = 0; column < 4; column += 1) {
      for (let row = 0; row < 4; row += 1) {
        output[column * 4 + row] =
          a[row] * b[column * 4] +
          a[4 + row] * b[column * 4 + 1] +
          a[8 + row] * b[column * 4 + 2] +
          a[12 + row] * b[column * 4 + 3];
      }
    }
    return output;
  }

  function transform(matrix, vector) {
    const output = [0, 0, 0, 0];
    for (let row = 0; row < 4; row += 1) {
      output[row] =
        matrix[row] * vector[0] +
        matrix[4 + row] * vector[1] +
        matrix[8 + row] * vector[2] +
        matrix[12 + row] * vector[3];
    }
    return output;
  }

  function project(x, y, aspect, height) {
    const matrix = multiply(perspective(aspect), lookAt());
    const clip = transform(matrix, [x - WORLD_WIDTH / 2, height || 0, y - WORLD_HEIGHT / 2, 1]);
    const w = clip[3] || 1;
    return { x: clip[0] / w, y: clip[1] / w, z: clip[2] / w };
  }

  function unproject(ndcX, ndcY, aspect, height) {
    const planeHeight = height || 0;
    const forward = normalize(subtract(CENTER, EYE));
    const right = normalize(cross(forward, UP));
    const cameraUp = cross(right, forward);
    const tangent = Math.tan(FOV / 2);
    const direction = normalize([
      forward[0] + right[0] * ndcX * aspect * tangent + cameraUp[0] * ndcY * tangent,
      forward[1] + right[1] * ndcX * aspect * tangent + cameraUp[1] * ndcY * tangent,
      forward[2] + right[2] * ndcX * aspect * tangent + cameraUp[2] * ndcY * tangent
    ]);
    if (direction[1] >= -0.0001) {
      return null;
    }
    const distance = (planeHeight - EYE[1]) / direction[1];
    return {
      x: EYE[0] + direction[0] * distance + WORLD_WIDTH / 2,
      y: EYE[2] + direction[2] * distance + WORLD_HEIGHT / 2
    };
  }

  function shader(gl, type, source) {
    const result = gl.createShader(type);
    gl.shaderSource(result, source);
    gl.compileShader(result);
    if (!gl.getShaderParameter(result, gl.COMPILE_STATUS)) {
      const message = gl.getShaderInfoLog(result);
      gl.deleteShader(result);
      throw new Error(message);
    }
    return result;
  }

  function program(gl) {
    const vertex = shader(gl, gl.VERTEX_SHADER, `
      attribute vec3 aPosition;
      attribute vec3 aNormal;
      attribute vec2 aUv;
      uniform mat4 uProjection;
      uniform mat4 uView;
      uniform mat4 uModel;
      varying vec3 vNormal;
      varying vec2 vUv;
      void main() {
        vNormal = aNormal;
        vUv = aUv;
        gl_Position = uProjection * uView * uModel * vec4(aPosition, 1.0);
      }
    `);
    const fragment = shader(gl, gl.FRAGMENT_SHADER, `
      precision mediump float;
      uniform vec3 uColor;
      uniform float uAlpha;
      uniform float uTextured;
      uniform sampler2D uTexture;
      varying vec3 vNormal;
      varying vec2 vUv;
      void main() {
        vec4 texel = texture2D(uTexture, vUv);
        vec4 base = mix(vec4(uColor, uAlpha), texel, uTextured);
        vec3 lightDirection = normalize(vec3(-0.45, 0.85, 0.55));
        float light = 0.68 + 0.32 * max(dot(normalize(vNormal), lightDirection), 0.0);
        light = mix(light, 1.0, uTextured);
        gl_FragColor = vec4(base.rgb * light, base.a);
      }
    `);
    const result = gl.createProgram();
    gl.attachShader(result, vertex);
    gl.attachShader(result, fragment);
    gl.linkProgram(result);
    gl.deleteShader(vertex);
    gl.deleteShader(fragment);
    if (!gl.getProgramParameter(result, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(result));
    }
    return result;
  }

  function meshData(positions, normals, uvs, indices) {
    const data = [];
    indices.forEach(index => {
      data.push(
        positions[index][0], positions[index][1], positions[index][2],
        normals[index][0], normals[index][1], normals[index][2],
        uvs[index][0], uvs[index][1]
      );
    });
    return new Float32Array(data);
  }

  function cubeData() {
    const faces = [
      { normal: [0, 0, 1], points: [[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]] },
      { normal: [0, 0, -1], points: [[0.5, -0.5, -0.5], [-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5]] },
      { normal: [1, 0, 0], points: [[0.5, -0.5, 0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5]] },
      { normal: [-1, 0, 0], points: [[-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, 0.5, -0.5]] },
      { normal: [0, 1, 0], points: [[-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5]] },
      { normal: [0, -1, 0], points: [[-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5], [-0.5, -0.5, 0.5]] }
    ];
    const positions = [];
    const normals = [];
    const uvs = [];
    const indices = [];
    faces.forEach(face => {
      const start = positions.length;
      face.points.forEach((point, index) => {
        positions.push(point);
        normals.push(face.normal);
        uvs.push([[0, 0], [1, 0], [1, 1], [0, 1]][index]);
      });
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    });
    return meshData(positions, normals, uvs, indices);
  }

  function quadData() {
    return meshData(
      [[-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]],
      [[0, 0, 1], [0, 0, 1], [0, 0, 1], [0, 0, 1]],
      [[0, 0], [1, 0], [1, 1], [0, 1]],
      [0, 1, 2, 0, 2, 3]
    );
  }

  function create(canvas) {
    const gl = canvas.getContext("webgl", { alpha: false, antialias: true }) || canvas.getContext("experimental-webgl");
    if (!gl) {
      return null;
    }
    const shaderProgram = program(gl);
    const locations = {
      position: gl.getAttribLocation(shaderProgram, "aPosition"),
      normal: gl.getAttribLocation(shaderProgram, "aNormal"),
      uv: gl.getAttribLocation(shaderProgram, "aUv"),
      projection: gl.getUniformLocation(shaderProgram, "uProjection"),
      view: gl.getUniformLocation(shaderProgram, "uView"),
      model: gl.getUniformLocation(shaderProgram, "uModel"),
      color: gl.getUniformLocation(shaderProgram, "uColor"),
      alpha: gl.getUniformLocation(shaderProgram, "uAlpha"),
      textured: gl.getUniformLocation(shaderProgram, "uTextured"),
      texture: gl.getUniformLocation(shaderProgram, "uTexture")
    };
    const cubeVertices = cubeData();
    const quadVertices = quadData();
    const cube = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, cube);
    gl.bufferData(gl.ARRAY_BUFFER, cubeVertices, gl.STATIC_DRAW);
    const cubeCount = cubeVertices.length / 8;
    const quad = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, quad);
    gl.bufferData(gl.ARRAY_BUFFER, quadVertices, gl.STATIC_DRAW);
    const quadCount = quadVertices.length / 8;
    const textures = new Map();
    let contextLost = false;

    function color(value) {
      const hex = value.replace("#", "");
      return [
        parseInt(hex.slice(0, 2), 16) / 255,
        parseInt(hex.slice(2, 4), 16) / 255,
        parseInt(hex.slice(4, 6), 16) / 255
      ];
    }

    function basicTexture(source, key) {
      if (textures.has(key)) {
        return textures.get(key);
      }
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      const record = { texture, ready: true, width: source.width, height: source.height };
      textures.set(key, record);
      return record;
    }

    function imageTexture(source, key) {
      if (textures.has(key)) {
        return textures.get(key);
      }
      const texture = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, texture);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
      const record = { texture, ready: false, width: 1, height: 1 };
      const image = new Image();
      image.onload = () => {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        record.ready = true;
        record.width = image.naturalWidth;
        record.height = image.naturalHeight;
      };
      image.src = source;
      textures.set(key, record);
      return record;
    }

    function canvasTexture(canvasSource, key) {
      return basicTexture(canvasSource, key);
    }

    function makeStarTexture() {
      const source = document.createElement("canvas");
      source.width = 128;
      source.height = 128;
      const context = source.getContext("2d");
      context.beginPath();
      for (let point = 0; point < 10; point += 1) {
        const radius = point % 2 === 0 ? 54 : 24;
        const angle = -Math.PI / 2 + point * Math.PI / 5;
        const x = 64 + Math.cos(angle) * radius;
        const y = 64 + Math.sin(angle) * radius;
        if (point === 0) {
          context.moveTo(x, y);
        } else {
          context.lineTo(x, y);
        }
      }
      context.closePath();
      context.fillStyle = "#ffd166";
      context.fill();
      context.strokeStyle = "#d98b16";
      context.lineWidth = 7;
      context.stroke();
      return canvasTexture(source, "star");
    }

    function makePlaceholderTexture() {
      const source = document.createElement("canvas");
      source.width = 128;
      source.height = 128;
      const context = source.getContext("2d");
      context.fillStyle = "#9b5de5";
      context.beginPath();
      context.arc(64, 64, 52, 0, Math.PI * 2);
      context.fill();
      context.fillStyle = "white";
      context.font = "bold 58px system-ui";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText("★", 64, 64);
      return canvasTexture(source, "placeholder");
    }

    function roundedLabel(context) {
      context.beginPath();
      context.moveTo(32, 4);
      context.lineTo(224, 4);
      context.quadraticCurveTo(252, 4, 252, 32);
      context.quadraticCurveTo(252, 60, 224, 60);
      context.lineTo(32, 60);
      context.quadraticCurveTo(4, 60, 4, 32);
      context.quadraticCurveTo(4, 4, 32, 4);
      context.closePath();
    }

    function labelTexture(monster) {
      const key = "label:" + monster.id + ":" + monster.name;
      if (textures.has(key)) {
        return textures.get(key);
      }
      const source = document.createElement("canvas");
      source.width = 256;
      source.height = 64;
      const context = source.getContext("2d");
      context.fillStyle = "rgba(255,255,255,0.94)";
      roundedLabel(context);
      context.fill();
      context.fillStyle = "#264653";
      context.font = "bold 30px 'Segoe UI', system-ui, sans-serif";
      context.textAlign = "center";
      context.textBaseline = "middle";
      context.fillText(monster.name, 128, 33, 224);
      return canvasTexture(source, key);
    }

    const starTexture = makeStarTexture();
    const placeholderTexture = makePlaceholderTexture();
    const whiteTexture = basicTexture((() => {
      const source = document.createElement("canvas");
      source.width = 1;
      source.height = 1;
      const context = source.getContext("2d");
      context.fillStyle = "white";
      context.fillRect(0, 0, 1, 1);
      return source;
    })(), "white");

    function bindMesh(buffer) {
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.enableVertexAttribArray(locations.position);
      gl.vertexAttribPointer(locations.position, 3, gl.FLOAT, false, 32, 0);
      gl.enableVertexAttribArray(locations.normal);
      gl.vertexAttribPointer(locations.normal, 3, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(locations.uv);
      gl.vertexAttribPointer(locations.uv, 2, gl.FLOAT, false, 32, 24);
    }

    function modelBox(x, baseY, y, width, height, depth) {
      return new Float32Array([
        width, 0, 0, 0,
        0, height, 0, 0,
        0, 0, depth, 0,
        x - WORLD_WIDTH / 2, baseY + height / 2, y - WORLD_HEIGHT / 2, 1
      ]);
    }

    function modelQuad(x, baseY, y, width, height) {
      return new Float32Array([
        width, 0, 0, 0,
        0, height, 0, 0,
        0, 0, 1, 0,
        x - WORLD_WIDTH / 2, baseY + height / 2, y - WORLD_HEIGHT / 2, 1
      ]);
    }

    function draw(buffer, count, model, tint, alpha, texture) {
      const rgb = color(tint);
      gl.uniformMatrix4fv(locations.model, false, model);
      gl.uniform3fv(locations.color, rgb);
      gl.uniform1f(locations.alpha, alpha === undefined ? 1 : alpha);
      gl.uniform1f(locations.textured, texture ? 1 : 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, texture ? texture.texture : whiteTexture.texture);
      gl.uniform1i(locations.texture, 0);
      bindMesh(buffer);
      gl.drawArrays(gl.TRIANGLES, 0, count);
    }

    function box(x, baseY, y, width, height, depth, tint, alpha) {
      draw(cube, cubeCount, modelBox(x, baseY, y, width, height, depth), tint, alpha, null);
    }

    function rectBox(rect, baseY, height, tint, alpha) {
      box(rect.x + rect.w / 2, baseY, rect.y + rect.h / 2, rect.w, height, rect.h, tint, alpha);
    }

    function texturedQuad(record, x, baseY, y, width, height, alpha) {
      draw(quad, quadCount, modelQuad(x, baseY, y, width, height), "#ffffff", alpha, record);
    }

    function resize() {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(canvas.clientWidth * ratio));
      const height = Math.max(1, Math.round(canvas.clientHeight * ratio));
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, canvas.width, canvas.height);
      return canvas.width / canvas.height;
    }

    function drawGround(model) {
      const corridor = model.world === "corridors";
      box(500, -8, 320, 1040, 8, 680, corridor ? "#c8bbdc" : "#8fbc72");
      box(500, 0, 320, 1000, 3, 640, corridor ? "#e9e3f4" : "#bfe3a1");
      if (corridor) {
        for (let x = 0; x <= 1000; x += 100) {
          box(x, 3, 320, 2, 1, 640, "#ded5ee");
        }
        for (let y = 0; y <= 640; y += 80) {
          box(500, 3, y, 1000, 1, 2, "#ded5ee");
        }
        model.walls.forEach(rect => {
          rectBox(rect, 3, 95, "#9b8bb4");
          rectBox({ x: rect.x + 4, y: rect.y + 4, w: Math.max(2, rect.w - 8), h: Math.max(2, rect.h - 8) }, 98, 5, "#b9a9d2");
        });
      } else {
        for (let index = 0; index < 24; index += 1) {
          const x = 55 + (index * 197) % 890;
          const y = 55 + (index * 109) % 530;
          box(x, 3, y, 4, 14, 4, "#2a9d8f");
          box(x, 17, y, 13, 6, 13, index % 2 ? "#fff4f8" : "#ffd166");
        }
      }
      box(500, 3, 26, 948, 8, 10, "#ffffff");
      box(500, 3, 614, 948, 8, 10, "#ffffff");
      box(26, 3, 320, 10, 8, 588, "#ffffff");
      box(974, 3, 320, 10, 8, 588, "#ffffff");
    }

    function drawObstacles(model) {
      model.obstacles.forEach(rect => {
        rectBox(rect, 3, 48, "#8999a3");
        rectBox({ x: rect.x + 10, y: rect.y + 8, w: rect.w * 0.55, h: rect.h * 0.55 }, 51, 24, "#a9b6bd");
      });
      model.traps.forEach(trap => {
        box(trap.x, 3, trap.y, trap.r * 2, 8, trap.r * 2, "#ffd166");
        for (let index = -2; index <= 2; index += 1) {
          box(trap.x, 11, trap.y + index * 13, trap.r * 1.55, 4, 6, "#9b5de5");
        }
      });
    }

    function drawPens(model) {
      model.pens.forEach(pen => {
        pen.fences.forEach(rect => rectBox(rect, 3, 46, pen.locked ? "#d99a5b" : "#e5b77e"));
        const gate = pen.gate;
        const tint = pen.locked ? "#ffd166" : "#06d6a0";
        box(gate.centerX, 34, gate.centerY, 36, 30, 22, tint);
        box(gate.centerX - 12, 64, gate.centerY, 7, 22, 7, tint);
        box(gate.centerX + (pen.locked ? 12 : 20), 64, gate.centerY, 7, 22, 7, tint);
        box(gate.centerX + (pen.locked ? 0 : 8), 86, gate.centerY, pen.locked ? 31 : 20, 7, 7, tint);
      });
    }

    function drawTransparent(model) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
      gl.depthMask(false);
      if (model.buildPreview) {
        rectBox(model.buildPreview, 5, 5, "#9b5de5", 0.35);
      }
      model.stars.forEach((star, index) => {
        const bob = Math.sin(model.time / 280 + index) * 8;
        box(star.x, 4, star.y, 42, 2, 24, "#264653", 0.16);
        texturedQuad(starTexture, star.x, 24 + bob, star.y, 54, 54, 1);
      });
      model.monsters.forEach(monster => {
        const position = monster.position;
        const record = imageTexture(monster.image, "monster:" + monster.id);
        const shown = record.ready ? record : placeholderTexture;
        const ratio = shown.height / shown.width;
        const width = 104;
        const height = Math.min(112, width * ratio);
        const phase = monster.id.split("").reduce((total, character) => total + character.charCodeAt(0), 0);
        const bob = Math.sin(model.time / 260 + phase) * 5;
        const scale = monster.dragged ? 1.15 : 1;
        box(position.x, 4, position.y, 72 * scale, 2, 38 * scale, "#264653", 0.2);
        texturedQuad(shown, position.x, 8 + bob, position.y, width * scale, height * scale, 1);
        texturedQuad(labelTexture(monster), position.x, height + 22 + bob, position.y, 150, 37.5, 0.96);
      });
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    function render(model) {
      if (contextLost) {
        return;
      }
      const aspect = resize();
      gl.clearColor(0.81, 0.91, 0.96, 1);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthFunc(gl.LEQUAL);
      gl.disable(gl.CULL_FACE);
      gl.useProgram(shaderProgram);
      gl.uniformMatrix4fv(locations.projection, false, perspective(aspect));
      gl.uniformMatrix4fv(locations.view, false, lookAt());
      drawGround(model);
      drawObstacles(model);
      drawPens(model);
      drawTransparent(model);
    }

    function screenToWorld(clientX, clientY, height) {
      const rect = canvas.getBoundingClientRect();
      const ndcX = (clientX - rect.left) / rect.width * 2 - 1;
      const ndcY = 1 - (clientY - rect.top) / rect.height * 2;
      return unproject(ndcX, ndcY, rect.width / rect.height, height);
    }

    canvas.addEventListener("webglcontextlost", event => {
      event.preventDefault();
      contextLost = true;
    });
    canvas.addEventListener("webglcontextrestored", () => {
      contextLost = false;
    });

    return { render, screenToWorld, resize };
  }

  const api = { create, project, unproject, perspective, lookAt };
  if (typeof module !== "undefined" && module.exports) {
    module.exports = api;
  } else {
    window.MonsterWorld3D = api;
  }
})();
