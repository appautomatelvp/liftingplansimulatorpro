/**
 * scene — part of the lifting simulator.
 * Clean Wide Flat Rigging & Heavy-Lift Engineering Testbed (No Seaport Clutter).
 * These files are assembled into one module so they share state, physics and the scene.
 */
        const _sceneDeps = {
            get THREE() { return THREE; },
            get GFX() { return typeof GFX !== 'undefined' ? GFX : null; },
            get state() { return state; },
            get phy() { return phy; },
            get MATS() { return MATS; },
            get pbrFactory() { return pbrFactory; },
            set pbrFactory(v) { pbrFactory = v; },
            get cadEdgeObjects() { return cadEdgeObjects; },
            set cadEdgeObjects(v) { cadEdgeObjects = v; },
            get scene() { return scene; },
            set scene(v) { scene = v; },
            get camera() { return camera; },
            set camera(v) { camera = v; },
            get sceneRenderer() { return sceneRenderer; },
            set sceneRenderer(v) { sceneRenderer = v; },
            get renderer() { return renderer; },
            set renderer(v) { renderer = v; },
            get envManager() { return envManager; },
            set envManager(v) { envManager = v; },
            get keyLight() { return keyLight; },
            set keyLight(v) { keyLight = v; },
            get fillLight() { return fillLight; },
            set fillLight(v) { fillLight = v; },
            get controls() { return controls; },
            set controls(v) { controls = v; },
            set prevFollowWorldPos(v) { if (typeof prevFollowWorldPos !== 'undefined') prevFollowWorldPos = v; },
            get cameraFollowMarker() { return cameraFollowMarker; },
            set cameraFollowMarker(v) { cameraFollowMarker = v; },
            get floorMesh() { return floorMesh; },
            set floorMesh(v) { floorMesh = v; },
            get gridHelper() { return gridHelper; },
            set gridHelper(v) { gridHelper = v; },
            get envDressing() { return envDressing; },
            set envDressing(v) { envDressing = v; },
            get waterMesh() { return waterMesh; },
            set waterMesh(v) { waterMesh = v; },
            get dunnageGroup() { return typeof dunnageGroup !== 'undefined' ? dunnageGroup : null; },
            set dunnageGroup(v) { dunnageGroup = v; },
            get craneVehicleGroup() { return typeof craneVehicleGroup !== 'undefined' ? craneVehicleGroup : null; },
            set craneVehicleGroup(v) { craneVehicleGroup = v; },
            get raycaster() { return raycaster; },
            set raycaster(v) { raycaster = v; },
            get mouse() { return mouse; },
            set mouse(v) { mouse = v; },
            get dragPlane() { return dragPlane; },
            set dragPlane(v) { dragPlane = v; },
            get buildPullDirectionCompass3D() { return buildPullDirectionCompass3D; },
            get buildCargoGroundAngleIndicator3D() { return buildCargoGroundAngleIndicator3D; },
            get onPointerDown() { return onPointerDown; },
            get onPointerMove() { return onPointerMove; },
            get onPointerUp() { return onPointerUp; },
            get onWindowResize() { return onWindowResize; },
            get buildWorld() { return buildWorld; },
            get L() { return L; },
            get rebuildDunnageBlocks() { return typeof rebuildDunnageBlocks === 'function' ? rebuildDunnageBlocks : null; },
            get craneDynamicParts() { return craneDynamicParts; },
            set craneDynamicParts(v) { craneDynamicParts = v; },
            get craneVehicleCache() { return craneVehicleCache; },
            get customCraneMeshes() { return customCraneMeshes; },
            get createTelescopicBoomMesh() { return createTelescopicBoomMesh; },
            get createLatticeBoomMesh() { return createLatticeBoomMesh; }
        };

        function initMaterials() { return GFX.SceneModules.initMaterials(_sceneDeps); }
        function getDynamicSlingMaterial(look = 'wire', wllT = 15.0) { return GFX.SceneModules.getDynamicSlingMaterial(look, wllT, _sceneDeps); }
        window.getDynamicSlingMaterial = getDynamicSlingMaterial;
        MATS.getDynamicSlingMaterial = getDynamicSlingMaterial;
        function applyCADFeatureEdges(rootGroup, useLightEdge = false) { return GFX.SceneModules.applyCADFeatureEdges(rootGroup, useLightEdge, _sceneDeps); }
        function createStudioEnvironmentMap(rendererInstance) { return GFX.SceneModules.createStudioEnvironmentMap(rendererInstance, THREE); }

        function initScene() { return GFX.SceneModules.initScene(_sceneDeps); }
        function createCircularGroundGeometry(radius = 460, groundId = 'flat') { return GFX.SceneModules.createCircularGroundGeometry(radius, groundId, _sceneDeps); }
        function groundSurfaceY(x, z) { return GFX.SceneModules.groundSurfaceY(x, z, state); }
        function supportY(x, z) { return GFX.SceneModules.supportY(x, z, _sceneDeps); }
        function supportNormal(x, z) { return GFX.SceneModules.supportNormal(x, z, _sceneDeps); }
        function boxCorners(L, W, H) { return GFX.SceneModules.boxCorners(L, W, H, THREE); }

        const SCENE_LABELS = GFX.SceneModules.SCENE_LABELS;
        const GROUND_LABELS = GFX.SceneModules.GROUND_LABELS;
        function buildWorld() { return GFX.SceneModules.buildWorld(_sceneDeps); }

        // --- 4. BUILD CLEAN RIGGING-FOCUSED CRANE & OVERHEAD HOIST MODES ---
        const craneVehicleCache = new Map();
        function buildCraneVehicle() { return GFX.SceneModules.buildCraneVehicle(_sceneDeps); }
        function warmUpCraneModels() { return GFX.SceneModules.warmUpCraneModels(_sceneDeps); }
        if (typeof window !== 'undefined' && typeof document !== 'undefined') {
            if ('requestIdleCallback' in window) {
                window.requestIdleCallback(() => warmUpCraneModels(), { timeout: 2000 });
            } else if (typeof window.addEventListener === 'function') {
                window.addEventListener('load', () => setTimeout(warmUpCraneModels, 800));
            }
        }

        // Helper: Builds a 4-section Nested Octagonal Telescopic Hydraulic Boom along local +Y from 0 to boomLen
        function createTelescopicBoomMesh(boomLen, mat) {
            const group = new THREE.Group();
            const sections = 4;
            const secLen = (boomLen * 1.08) / sections;

            for (let s = 0; s < sections; s++) {
                const frac = s / sections;
                const rBot = 0.56 - s * 0.085;
                const rTop = rBot - 0.015;
                const yStart = frac * (boomLen - secLen * 0.35);
                const actualLen = s === sections - 1 ? (boomLen - yStart) : secLen;

                const tube = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, actualLen, 8), s === 0 ? mat : MATS.forgedAlloy);
                tube.rotation.y = Math.PI / 8;
                tube.scale.set(0.88, 1, 1.06); // Authentic Liebherr Oviform oval-octagonal cross section
                tube.position.set(0, yStart + actualLen / 2, 0);
                tube.castShadow = true;
                group.add(tube);

                if (s < sections - 1) {
                    const collar = new THREE.Mesh(new THREE.CylinderGeometry(rTop + 0.035, rTop + 0.035, 0.28, 8), MATS.darkSteel);
                    collar.rotation.y = Math.PI / 8;
                    collar.scale.set(0.88, 1, 1.06);
                    collar.position.set(0, yStart + actualLen - 0.1, 0);
                    group.add(collar);
                }
            }

            // Luffing Cylinder Upper Pin Boss on Base Section (at y = 6.2m)
            const lugBoss = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.65, 0.45), MATS.darkSteel);
            lugBoss.position.set(0, 6.2, 0.42);
            group.add(lugBoss);

            // Boom Nose Multi-Sheave Headblock Assembly at y = boomLen
            const headCheek = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.05, 0.86), MATS.darkSteel);
            headCheek.position.set(0, boomLen - 0.1, 0.18);
            headCheek.castShadow = true;
            group.add(headCheek);

            [-0.18, 0.18].forEach(sx => {
                const sheave = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 24), MATS.craneYellow);
                sheave.rotation.z = Math.PI / 2;
                sheave.position.set(sx, boomLen + 0.02, 0.36);
                group.add(sheave);
            });

            return group;
        }

        // Builds a 3D Compass Rose & Pulling Vector Arrow around the Cargo so users see exact Rotation & Pull Direction
        function buildPullDirectionCompass3D() {
            pullCompassGroup = new THREE.Group();
            pullCompassGroup.position.set(0, 0.02, 0);

            const outerRing = new THREE.Mesh(
                new THREE.RingGeometry(4.2, 4.30, 64),
                new THREE.MeshBasicMaterial({ color: 0x0284c7, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
            );
            outerRing.rotation.x = -Math.PI / 2;
            outerRing.userData.noCADEdge = true;
            pullCompassGroup.add(outerRing);

            const innerRing = new THREE.Mesh(
                new THREE.RingGeometry(2.8, 2.85, 48),
                new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide, transparent: true, opacity: 0.28 })
            );
            innerRing.rotation.x = -Math.PI / 2;
            innerRing.userData.noCADEdge = true;
            pullCompassGroup.add(innerRing);

            pullDirectionArrow = new THREE.ArrowHelper(
                new THREE.Vector3(1, 0, 0),
                new THREE.Vector3(0, 0.12, 0),
                3.5,
                0x10b981,
                0.55,
                0.32
            );
            pullDirectionArrow.visible = false;
            pullCompassGroup.add(pullDirectionArrow);

            scene.add(pullCompassGroup);
        }

        // ============================================================================
        // 9C. ULTRA-CLEAR 3D GROUND ANGLE INDICATOR & SPREADER REFERENCE AXES
        // Yellow Ribbon (Parallel to Spreader) & Red Ribbon (Perpendicular to Spreader),
        // Swept Arc, and Large Clean Degree Readout outside the cargo.
        // ============================================================================
        let groundAngleBadgeTexture = null;
        let groundAngleBadgeCanvas = null;
        let groundAngleParts = {};
        let containerHomePadGroup = null;

        /** ISO / container-family cargo — yellow home-pad L marks apply. */
        function isContainerFamilyCargo(type) {
            const t = String(type || state.cargoType || '').toLowerCase();
            if (!t || t === 'excavator') return false;
            return /container|iso|opentop|flatrack|platform|reefer|isotank|halfheight|drybulk/.test(t);
        }

        /** Clear frozen home pad so the next grounded pose becomes the new reference. */
        function invalidateContainerHomePad() {
            if (phy) phy.containerHomePad = null;
            if (containerHomePadGroup) containerHomePadGroup.visible = false;
        }

        function ensureContainerHomePadGroup() {
            if (containerHomePadGroup && containerHomePadGroup.parent && containerHomePadGroup.userData.thickLegs) {
                return containerHomePadGroup;
            }
            if (containerHomePadGroup && containerHomePadGroup.parent) {
                scene.remove(containerHomePadGroup);
            }
            containerHomePadGroup = new THREE.Group();
            containerHomePadGroup.name = 'ContainerHomePadMarks';
            const mat = new THREE.MeshBasicMaterial({
                color: 0xfacc15,
                transparent: true,
                opacity: 0.92,
                depthWrite: false,
                fog: false
            });
            // 4 corners × 2 legs — solid ribbons (~20 cm thick), not hairline GL lines
            const legs = [];
            for (let i = 0; i < 8; i++) {
                const mesh = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), mat);
                mesh.frustumCulled = false;
                mesh.renderOrder = 28;
                mesh.userData.noCADEdge = true;
                containerHomePadGroup.add(mesh);
                legs.push(mesh);
            }
            containerHomePadGroup.userData.thickLegs = legs;
            scene.add(containerHomePadGroup);
            return containerHomePadGroup;
        }

        /**
         * Yellow L chalk marks at the four ground corners of a container, offset 30 cm
         * outside each corner, ~20 cm stroke thickness. Stamped while seated; frozen on
         * first lift so set-down drift from wind/rain is visible against the original pad.
         */
        function updateContainerHomePadMarks() {
            if (!scene || !phy) return;
            if (!isContainerFamilyCargo(state.cargoType)) {
                if (containerHomePadGroup) containerHomePadGroup.visible = false;
                return;
            }
            const g = ensureContainerHomePadGroup();
            const grounded = !!(state.poseLock || (phy.groundClearance || 0) < 0.08);
            let pad = phy.containerHomePad;

            if ((!pad || !pad.frozen) && grounded && phy.cargoPos) {
                const yaw = THREE.MathUtils.degToRad(state.cargoYawDeg || 0);
                pad = phy.containerHomePad = {
                    frozen: false,
                    x: phy.cargoPos.x,
                    z: phy.cargoPos.z,
                    yaw,
                    L: Math.max(0.5, state.L || 6),
                    W: Math.max(0.5, state.W || 2.4)
                };
            }
            if (pad && !pad.frozen && !grounded) {
                pad.frozen = true;
            }
            if (!pad) {
                g.visible = false;
                return;
            }

            const OFF = 0.30;   // inner edge of L is 30 cm outside container corner
            const THICK = 0.20; // ~20 cm chalk stroke width
            const ARM = 0.85;   // L leg length along each edge (excludes corner block)
            const HGT = 0.025;
            const y = HGT * 0.5;
            const halfL = pad.L * 0.5;
            const halfW = pad.W * 0.5;
            const cy = Math.cos(pad.yaw);
            const sy = Math.sin(pad.yaw);
            const toWorld = (lx, lz) => ({
                x: pad.x + lx * cy + lz * sy,
                z: pad.z - lx * sy + lz * cy
            });

            const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]];
            const legs = g.userData.thickLegs;
            for (let c = 0; c < 4; c++) {
                const sx = corners[c][0];
                const sz = corners[c][1];
                // Both legs include the THICK×THICK corner block so the outer
                // corner meets as a clean square (no stepped / broken notch).
                // Along-L: x ∈ [halfL+OFF-ARM, halfL+OFF+THICK], z ∈ [halfW+OFF, halfW+OFF+THICK]
                const alongL = legs[c * 2];
                const lx0 = sx * (halfL + OFF + (THICK - ARM) * 0.5);
                const lz0 = sz * (halfW + OFF + THICK * 0.5);
                const w0 = toWorld(lx0, lz0);
                alongL.position.set(w0.x, y, w0.z);
                alongL.rotation.set(0, pad.yaw, 0);
                alongL.scale.set(ARM + THICK, HGT, THICK);

                // Along-W: x ∈ [halfL+OFF, halfL+OFF+THICK], z ∈ [halfW+OFF-ARM, halfW+OFF+THICK]
                const alongW = legs[c * 2 + 1];
                const lx1 = sx * (halfL + OFF + THICK * 0.5);
                const lz1 = sz * (halfW + OFF + (THICK - ARM) * 0.5);
                const w1 = toWorld(lx1, lz1);
                alongW.position.set(w1.x, y, w1.z);
                alongW.rotation.set(0, pad.yaw, 0);
                alongW.scale.set(THICK, HGT, ARM + THICK);
            }
            g.visible = true;
        }

        function makeAxisTagTexture(text, color, bgColor = 'rgba(15, 23, 42, 0.94)') {
            const canvas = document.createElement('canvas');
            canvas.width = 400;
            canvas.height = 80;
            const ctx = canvas.getContext('2d');
            ctx.clearRect(0, 0, 400, 80);

            // Card background
            ctx.fillStyle = bgColor;
            ctx.strokeStyle = color;
            ctx.lineWidth = 3;
            const x = 4, y = 4, w = 392, h = 72, r = 16;
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
            else ctx.rect(x, y, w, h);
            ctx.fill();
            ctx.stroke();

            // Text
            ctx.fillStyle = color;
            ctx.font = 'bold 28px "JetBrains Mono", monospace, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(text, 200, 40);

            const tex = new THREE.CanvasTexture(canvas);
            tex.minFilter = THREE.LinearFilter;
            tex.magFilter = THREE.LinearFilter;
            return tex;
        }

        function getGroundAngleBadgeTexture(angleDeg) {
            if (!groundAngleBadgeCanvas) {
                groundAngleBadgeCanvas = document.createElement('canvas');
                groundAngleBadgeCanvas.width = 380;
                groundAngleBadgeCanvas.height = 190;
            }
            const ctx = groundAngleBadgeCanvas.getContext('2d');
            ctx.clearRect(0, 0, 380, 190);

            // Sleek Rounded Pill Card Background
            const x = 12, y = 12, w = 356, h = 166, r = 36;
            ctx.beginPath();
            if (ctx.roundRect) ctx.roundRect(x, y, w, h, r);
            else ctx.rect(x, y, w, h);
            ctx.closePath();

            // Dark glassy gradient
            const grad = ctx.createLinearGradient(0, y, 0, y + h);
            grad.addColorStop(0, 'rgba(10, 18, 30, 0.96)');
            grad.addColorStop(1, 'rgba(4, 8, 15, 0.99)');
            ctx.fillStyle = grad;
            ctx.fill();

            // Glowing border (Amber if skewed, Cyan if aligned)
            const absA = Math.abs(angleDeg);
            ctx.lineWidth = 6;
            ctx.strokeStyle = absA > 0.1 ? '#f59e0b' : '#38bdf8';
            ctx.stroke();

            // HUGE, CLEAR, BOLD ANGLE NUMBER ONLY - NO EXTRA TEXT/CLUTTER!
            ctx.fillStyle = absA > 0.1 ? '#fbbf24' : '#38bdf8';
            ctx.font = '900 110px "JetBrains Mono", monospace, sans-serif';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            const sign = (angleDeg > 0.05) ? '+' : (angleDeg < -0.05 ? '' : '');
            const angleStr = `${sign}${angleDeg.toFixed(1)}°`;
            ctx.fillText(angleStr, 190, 95);

            if (!groundAngleBadgeTexture) {
                groundAngleBadgeTexture = new THREE.CanvasTexture(groundAngleBadgeCanvas);
                groundAngleBadgeTexture.minFilter = THREE.LinearFilter;
                groundAngleBadgeTexture.magFilter = THREE.LinearFilter;
                groundAngleBadgeTexture.generateMipmaps = false;
            } else {
                groundAngleBadgeTexture.needsUpdate = true;
            }
            return groundAngleBadgeTexture;
        }

        function buildCargoGroundAngleIndicator3D() {
            if (cargoGroundAngleGroup) {
                scene.remove(cargoGroundAngleGroup);
                cargoGroundAngleGroup.traverse(o => {
                    if (o.geometry && o.geometry.dispose) o.geometry.dispose();
                    if (o.material && o.material.dispose) o.material.dispose();
                });
            }

            cargoGroundAngleGroup = new THREE.Group();
            cargoGroundAngleGroup.name = 'Cargo_Ground_Angle_Indicator';
            cargoGroundAngleGroup.position.set(0, 0.012, 0);

            const R = Math.max(3.8, Math.hypot((state.L || 6) * 0.5, (state.W || 2.4) * 0.5) + 0.95);

            // 1. Concentric Protractor Graduation Rings
            const outerRing = new THREE.Mesh(
                new THREE.RingGeometry(R - 0.04, R + 0.04, 96),
                new THREE.MeshBasicMaterial({ color: 0x0284c7, side: THREE.DoubleSide, transparent: true, opacity: 0.55 })
            );
            outerRing.rotation.x = -Math.PI / 2;
            outerRing.userData.noCADEdge = true;
            cargoGroundAngleGroup.add(outerRing);

            const innerRing = new THREE.Mesh(
                new THREE.RingGeometry(R * 0.45 - 0.03, R * 0.45 + 0.03, 64),
                new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.35 })
            );
            innerRing.rotation.x = -Math.PI / 2;
            innerRing.userData.noCADEdge = true;
            cargoGroundAngleGroup.add(innerRing);

            // 2. 360° Protractor Graduation Ticks
            const tickPositions = [];
            for (let deg = 0; deg < 360; deg += 15) {
                const rad = deg * Math.PI / 180;
                const cosA = Math.cos(rad);
                const sinA = -Math.sin(rad);

                const isCardinal = (deg % 90 === 0);
                const isMajor = (deg % 30 === 0 || deg % 45 === 0);
                const tickLen = isCardinal ? 0.60 : (isMajor ? 0.40 : 0.22);
                const rIn = R - tickLen;
                const rOut = R;

                tickPositions.push(rIn * cosA, 0.002, rIn * sinA);
                tickPositions.push(rOut * cosA, 0.002, rOut * sinA);
            }
            const tickGeo = new THREE.BufferGeometry();
            tickGeo.setAttribute('position', new THREE.Float32BufferAttribute(tickPositions, 3));
            const tickMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.65 });
            const ticksLine = new THREE.LineSegments(tickGeo, tickMat);
            ticksLine.userData.noCADEdge = true;
            cargoGroundAngleGroup.add(ticksLine);

            // ====================================================================
            // 3. VẠCH VÀNG: SONG SONG VỚI NGÁNG / SPREADER BEAM (PARALLEL AXIS)
            // ====================================================================
            const yellowGroup = new THREE.Group();
            yellowGroup.name = 'Yellow_Spreader_Parallel_Group';

            const yellowRibbon = new THREE.Mesh(
                new THREE.PlaneGeometry(2 * (R + 0.8), 0.16),
                new THREE.MeshBasicMaterial({ color: 0xfacc15, side: THREE.DoubleSide, depthWrite: false })
            );
            yellowRibbon.rotation.x = -Math.PI / 2;
            yellowRibbon.position.y = 0.003;
            yellowRibbon.userData.noCADEdge = true;
            yellowGroup.add(yellowRibbon);

            const yellowArrowFwd = new THREE.Mesh(
                new THREE.ConeGeometry(0.18, 0.45, 14),
                new THREE.MeshBasicMaterial({ color: 0xfacc15 })
            );
            yellowArrowFwd.rotation.z = -Math.PI / 2;
            yellowArrowFwd.position.set(R + 0.85, 0.003, 0);
            yellowArrowFwd.userData.noCADEdge = true;
            yellowGroup.add(yellowArrowFwd);

            const yellowArrowBack = new THREE.Mesh(
                new THREE.ConeGeometry(0.18, 0.45, 14),
                new THREE.MeshBasicMaterial({ color: 0xfacc15 })
            );
            yellowArrowBack.rotation.z = Math.PI / 2;
            yellowArrowBack.position.set(-(R + 0.85), 0.003, 0);
            yellowArrowBack.userData.noCADEdge = true;
            yellowGroup.add(yellowArrowBack);

            // Yellow Reference Tag
            const yellowTagTex = makeAxisTagTexture('// SONG SONG NGÁNG (0°)', '#facc15');
            const yellowTagMesh = new THREE.Mesh(
                new THREE.PlaneGeometry(1.9, 0.38),
                new THREE.MeshBasicMaterial({ map: yellowTagTex, side: THREE.DoubleSide, transparent: true, depthWrite: false })
            );
            yellowTagMesh.rotation.x = -Math.PI / 2;
            yellowTagMesh.position.set(R * 0.58, 0.005, 0.32);
            yellowTagMesh.userData.noCADEdge = true;
            yellowGroup.add(yellowTagMesh);

            cargoGroundAngleGroup.add(yellowGroup);

            // ====================================================================
            // 4. VẠCH ĐỎ: VUÔNG GÓC VỚI NGÁNG / SPREADER BEAM (PERPENDICULAR AXIS)
            // ====================================================================
            const redGroup = new THREE.Group();
            redGroup.name = 'Red_Spreader_Perpendicular_Group';

            const redRibbon = new THREE.Mesh(
                new THREE.PlaneGeometry(2 * (R + 0.8), 0.16),
                new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide, depthWrite: false })
            );
            redRibbon.rotation.x = -Math.PI / 2;
            redRibbon.position.y = 0.003;
            redRibbon.userData.noCADEdge = true;
            redGroup.add(redRibbon);

            const redArrowPos = new THREE.Mesh(
                new THREE.ConeGeometry(0.18, 0.45, 14),
                new THREE.MeshBasicMaterial({ color: 0xef4444 })
            );
            redArrowPos.rotation.z = -Math.PI / 2;
            redArrowPos.position.set(R + 0.85, 0.003, 0);
            redArrowPos.userData.noCADEdge = true;
            redGroup.add(redArrowPos);

            const redArrowNeg = new THREE.Mesh(
                new THREE.ConeGeometry(0.18, 0.45, 14),
                new THREE.MeshBasicMaterial({ color: 0xef4444 })
            );
            redArrowNeg.rotation.z = Math.PI / 2;
            redArrowNeg.position.set(-(R + 0.85), 0.003, 0);
            redArrowNeg.userData.noCADEdge = true;
            redGroup.add(redArrowNeg);

            // Red Reference Tag
            const redTagTex = makeAxisTagTexture('⊥ VUÔNG GÓC NGÁNG (90°)', '#ef4444');
            const redTagMesh = new THREE.Mesh(
                new THREE.PlaneGeometry(1.9, 0.38),
                new THREE.MeshBasicMaterial({ map: redTagTex, side: THREE.DoubleSide, transparent: true, depthWrite: false })
            );
            redTagMesh.rotation.x = -Math.PI / 2;
            redTagMesh.position.set(R * 0.58, 0.005, 0.32);
            redTagMesh.userData.noCADEdge = true;
            redGroup.add(redTagMesh);

            cargoGroundAngleGroup.add(redGroup);

            // ====================================================================
            // 5. Dynamic Cargo Heading Axis (Local +X of Cargo)
            // ====================================================================
            const headingGroup = new THREE.Group();
            headingGroup.name = 'Cargo_Heading_Group';

            const headingRibbon = new THREE.Mesh(
                new THREE.PlaneGeometry(R + 0.65, 0.16),
                new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, depthWrite: false })
            );
            headingRibbon.rotation.x = -Math.PI / 2;
            headingRibbon.position.set((R + 0.65) * 0.5, 0.004, 0);
            headingRibbon.userData.noCADEdge = true;
            headingGroup.add(headingRibbon);

            const headingArrow = new THREE.Mesh(
                new THREE.ConeGeometry(0.20, 0.50, 14),
                new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
            );
            headingArrow.rotation.z = -Math.PI / 2;
            headingArrow.position.set(R + 0.70, 0.004, 0);
            headingArrow.userData.noCADEdge = true;
            headingGroup.add(headingArrow);

            // Interactive 3D Rotation Handle Ring for direct mouse drag
            const handleMesh = new THREE.Mesh(
                new THREE.TorusGeometry(0.28, 0.06, 12, 24),
                new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.5, roughness: 0.3 })
            );
            handleMesh.rotation.x = Math.PI / 2;
            handleMesh.position.set(R + 0.70, 0.018, 0);
            handleMesh.userData.dragType = 'cargoYaw';
            handleMesh.userData.noCADEdge = true;
            cargoYawGizmoHandle = handleMesh;
            headingGroup.add(handleMesh);

            cargoGroundAngleGroup.add(headingGroup);

            // 6. Dynamic Swept Angle Arc & Shaded Sector
            const sectorMesh = new THREE.Mesh(
                new THREE.BufferGeometry(),
                new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide, transparent: true, opacity: 0.28, depthWrite: false })
            );
            sectorMesh.userData.noCADEdge = true;
            cargoGroundAngleGroup.add(sectorMesh);

            const arcLine = new THREE.Line(
                new THREE.BufferGeometry(),
                new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.85 })
            );
            arcLine.userData.noCADEdge = true;
            cargoGroundAngleGroup.add(arcLine);

            // 7. Rotated Cargo Ground Footprint Rectangle Outline
            const footprintGeo = new THREE.BufferGeometry();
            const footprintMat = new THREE.LineBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.55 });
            const footprintLine = new THREE.Line(footprintGeo, footprintMat);
            footprintLine.userData.noCADEdge = true;
            cargoGroundAngleGroup.add(footprintLine);

            // 8. Large Dynamic 3D Ground Angle Readout Badge (Numbers Only, Placed Outside Footprint)
            const badgeTex = getGroundAngleBadgeTexture(state.cargoYawDeg || 0);
            const badgeMesh = new THREE.Mesh(
                new THREE.PlaneGeometry(2.0, 1.0),
                new THREE.MeshBasicMaterial({ map: badgeTex, side: THREE.DoubleSide, transparent: true, opacity: 0.98, depthWrite: false })
            );
            badgeMesh.rotation.x = -Math.PI / 2;
            badgeMesh.position.set(R + 1.25, 0.007, 0);
            badgeMesh.userData.noCADEdge = true;
            cargoGroundAngleGroup.add(badgeMesh);

            // Cache parts for rapid dynamic updates
            groundAngleParts = {
                R,
                outerRing,
                innerRing,
                ticksLine,
                yellowGroup,
                redGroup,
                headingGroup,
                sectorMesh,
                arcLine,
                footprintLine,
                badgeMesh,
                handleMesh
            };

            scene.add(cargoGroundAngleGroup);
            updateCargoGroundAngleIndicator3D();
        }

        function updateCargoGroundAngleIndicator3D() {
            // Home-pad L marks are independent of the ground-angle gizmo visibility
            if (typeof updateContainerHomePadMarks === 'function') updateContainerHomePadMarks();

            if (!cargoGroundAngleGroup || !groundAngleParts.outerRing) return;

            // Visibility driven by displayOptions
            const showGround = (state.displayOptions && state.displayOptions.showGroundAngle !== undefined)
                ? state.displayOptions.showGroundAngle
                : (state.showGroundAngleIndicator !== false);

            cargoGroundAngleGroup.visible = Boolean(showGround);
            if (!showGround) return;

            const yawDeg = state.cargoYawDeg || 0;
            const yawRad = THREE.MathUtils.degToRad(yawDeg);
            const { L, W } = state;
            const currentR = Math.max(3.8, Math.hypot((L || 6) * 0.5, (W || 2.4) * 0.5) + 0.95);

            if (Math.abs(currentR - groundAngleParts.R) > 0.35) {
                buildCargoGroundAngleIndicator3D();
                return;
            }

            const R = groundAngleParts.R;

            // Spreader reference orientation (Yellow is parallel to spreader, Red is perpendicular)
            const spreaderDeg = state.spreaderAlignWithCargo ? yawDeg : (state.spreaderYawDeg || 0);
            const spreaderRad = THREE.MathUtils.degToRad(spreaderDeg);

            // 1. Rotate Yellow Group (Parallel to Spreader)
            if (groundAngleParts.yellowGroup) {
                groundAngleParts.yellowGroup.rotation.y = spreaderRad;
            }

            // 2. Rotate Red Group (Perpendicular to Spreader)
            if (groundAngleParts.redGroup) {
                groundAngleParts.redGroup.rotation.y = spreaderRad + Math.PI / 2;
            }

            // 3. Rotate Heading Group (Cargo Orientation)
            if (groundAngleParts.headingGroup) {
                groundAngleParts.headingGroup.rotation.y = yawRad;
            }

            // 4. Update Swept Angle Arc & Shaded Sector (Between Spreader and Cargo Heading)
            const deltaRad = yawRad - spreaderRad;
            const deltaDeg = yawDeg - spreaderDeg;
            const arcRadius = R * 0.72;
            const segCount = Math.max(4, Math.min(48, Math.round(Math.abs(deltaDeg) / 3)));
            const sectorVertices = [];
            const arcPoints = [];

            if (Math.abs(deltaDeg) > 0.2) {
                for (let i = 0; i <= segCount; i++) {
                    const frac = i / segCount;
                    const a = spreaderRad + frac * deltaRad;
                    const px = arcRadius * Math.cos(a);
                    const pz = -arcRadius * Math.sin(a);
                    arcPoints.push(px, 0.005, pz);

                    if (i < segCount) {
                        const aNext = spreaderRad + ((i + 1) / segCount) * deltaRad;
                        const nx = arcRadius * Math.cos(aNext);
                        const nz = -arcRadius * Math.sin(aNext);
                        sectorVertices.push(0, 0.004, 0);
                        sectorVertices.push(px, 0.004, pz);
                        sectorVertices.push(nx, 0.004, nz);
                    }
                }
                groundAngleParts.sectorMesh.visible = true;
                groundAngleParts.sectorMesh.geometry.dispose();
                groundAngleParts.sectorMesh.geometry = new THREE.BufferGeometry();
                groundAngleParts.sectorMesh.geometry.setAttribute('position', new THREE.Float32BufferAttribute(sectorVertices, 3));

                groundAngleParts.arcLine.visible = true;
                groundAngleParts.arcLine.geometry.dispose();
                groundAngleParts.arcLine.geometry = new THREE.BufferGeometry();
                groundAngleParts.arcLine.geometry.setAttribute('position', new THREE.Float32BufferAttribute(arcPoints, 3));
            } else {
                groundAngleParts.sectorMesh.visible = false;
                groundAngleParts.arcLine.visible = false;
            }

            // 5. Update Rotated Cargo Footprint Outline
            const halfL = (L || 6) * 0.5;
            const halfW = (W || 2.4) * 0.5;
            const cornersLocal = [
                new THREE.Vector3(-halfL, 0.003, -halfW),
                new THREE.Vector3(halfL, 0.003, -halfW),
                new THREE.Vector3(halfL, 0.003, halfW),
                new THREE.Vector3(-halfL, 0.003, halfW),
                new THREE.Vector3(-halfL, 0.003, -halfW)
            ];
            const footprintPos = [];
            cornersLocal.forEach(p => {
                p.applyAxisAngle(new THREE.Vector3(0, 1, 0), yawRad);
                footprintPos.push(p.x, p.y, p.z);
            });
            groundAngleParts.footprintLine.geometry.setAttribute('position', new THREE.Float32BufferAttribute(footprintPos, 3));
            groundAngleParts.footprintLine.geometry.attributes.position.needsUpdate = true;

            // 6. Update Large Angle Readout Badge (Numbers Only, Placed Outside Footprint)
            getGroundAngleBadgeTexture(yawDeg);

            // Position badge cleanly outside cargo perimeter at R + 1.25
            const badgeAngle = (Math.abs(deltaDeg) > 1.0) ? (spreaderRad + deltaRad * 0.5) : yawRad;
            const badgeDist = R + 1.25;
            const bx = badgeDist * Math.cos(badgeAngle);
            const bz = -badgeDist * Math.sin(badgeAngle);
            if (groundAngleParts.badgeMesh) {
                groundAngleParts.badgeMesh.position.set(bx, 0.007, bz);
                // ALWAYS VISIBLE - do not hide when cargo is lifted in the air!
                groundAngleParts.badgeMesh.visible = true;
            }

            // Follow cargo ground position
            if (phy.cargoPos) {
                cargoGroundAngleGroup.position.x = phy.cargoPos.x;
                cargoGroundAngleGroup.position.z = phy.cargoPos.z;
            }
        }

        // Helper to generate a realistic 3D Lattice Crane Boom / Truss along local +Y axis from 0 to boomLen
        function createLatticeBoomMesh(boomLen, width, mat) {
            const group = new THREE.Group();
            const halfW = width / 2;
            const chordMat = mat || MATS.yellowHazard;
            // Unique geometries per chord so deformation / UV never share torn buffers
            const makeChord = (cx, cz) => {
                const chord = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, boomLen, 10), chordMat);
                chord.position.set(cx, boomLen / 2, cz);
                chord.castShadow = true;
                chord.receiveShadow = true;
                group.add(chord);
            };
            makeChord(-halfW, -halfW);
            makeChord(halfW, -halfW);
            makeChord(-halfW, halfW);
            makeChord(halfW, halfW);

            const numBays = Math.max(6, Math.round(boomLen / 1.4));
            const bayH = boomLen / numBays;
            const strutLen = Math.hypot(width, bayH);

            for (let i = 0; i < numBays; i++) {
                const yMid = (i + 0.5) * bayH;
                // Bay frames (box) + diagonal lacing — full 3D volume, not a flat X
                [[-halfW, -halfW, halfW, -halfW], [-halfW, halfW, halfW, halfW],
                 [-halfW, -halfW, -halfW, halfW], [halfW, -halfW, halfW, halfW]].forEach(([x0, z0, x1, z1]) => {
                    const dx = x1 - x0, dz = z1 - z0;
                    const len = Math.hypot(dx, dz) || 0.01;
                    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, len, 6), chordMat);
                    rail.position.set((x0 + x1) * 0.5, yMid, (z0 + z1) * 0.5);
                    rail.quaternion.setFromUnitVectors(
                        new THREE.Vector3(0, 1, 0),
                        new THREE.Vector3(dx, 0, dz).normalize()
                    );
                    rail.castShadow = true;
                    group.add(rail);
                });
                [-halfW, halfW].forEach(fz => {
                    const s = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, strutLen, 6), chordMat);
                    s.position.set(0, yMid, fz);
                    s.rotation.z = Math.atan2(width, bayH) * (i % 2 === 0 ? 1 : -1);
                    s.castShadow = true;
                    group.add(s);
                });
                [-halfW, halfW].forEach(fx => {
                    const sSide = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, strutLen, 6), chordMat);
                    sSide.position.set(fx, yMid, 0);
                    sSide.rotation.x = Math.atan2(width, bayH) * (i % 2 === 0 ? -1 : 1);
                    sSide.castShadow = true;
                    group.add(sSide);
                });
            }

            // End plates at both tips so the lattice reads as a closed compression beam
            [0, boomLen].forEach(yTip => {
                const tipHead = new THREE.Mesh(
                    new THREE.BoxGeometry(width + 0.08, 0.10, width + 0.08),
                    MATS.yellowHazard || chordMat
                );
                tipHead.position.set(0, yTip, 0);
                tipHead.castShadow = true;
                group.add(tipHead);
            });

            return group;
        }

        // Updates the 3D Crane Boom / Trolley & 4-Part Hoist Ropes to dynamically track `phy.hookPos`
        function updateCraneKinematics() {
            const hookNow = phy.hookPos;
            // The crane structure (trolley / boom nose) sits over the winch-driven
            // suspension point; the physical hook block hangs from it on the elastic
            // hoist rope and may sway (dynamics.js).  Fall back to the hook itself
            // whenever the hoist state is not in sync (fresh teleport, rigid mode).
            let hp = hookNow;
            const hoist = phy.hoist;
            if (hoist && hoist.kin && hoist.off) {
                const expected = hoist.kin.clone().add(hoist.off);
                if (expected.distanceToSquared(hookNow) < 0.05 * 0.05) hp = hoist.kin;
            }
            const ropeTopOffset = 0.54; // Top of hook block sheaves relative to hookPos
            const upAxis = new THREE.Vector3(0, 1, 0);
            const invHookQuat = hookAssemblyGroup.getWorldQuaternion(new THREE.Quaternion()).invert();

            const updateHoistFalls = (topY) => {
                // Sheave crown (hook-local) -> suspension point (hook-local): the falls
                // tilt when the block swings under the boom nose.
                const toTop = new THREE.Vector3(hp.x - hookNow.x, topY - (hookNow.y + ropeTopOffset), hp.z - hookNow.z).applyQuaternion(invHookQuat);
                if (toTop.y < 0.4) toTop.y = 0.4;
                const ropeLen = toTop.length();
                const dir = toTop.clone().normalize();
                const q = new THREE.Quaternion().setFromUnitVectors(upAxis, dir);
                const mid = toTop.clone().multiplyScalar(0.5);
                mid.y += ropeTopOffset;
                const fallOffsets = [
                    [-0.275, 0],
                    [-0.025, 0],
                    [ 0.025, 0],
                    [ 0.275, 0]
                ];
                let hasFourFalls = false;
                for (let idx = 0; idx < 4; idx++) {
                    const fall = hookAssemblyGroup.getObjectByName('hoistFall' + idx);
                    if (fall) {
                        hasFourFalls = true;
                        fall.scale.set(1, ropeLen, 1);
                        fall.position.set(fallOffsets[idx][0] + mid.x, mid.y, fallOffsets[idx][1] + mid.z);
                        fall.quaternion.copy(q);
                    }
                }
                const ropeL = hookAssemblyGroup.getObjectByName('hoistRopeL');
                const ropeR = hookAssemblyGroup.getObjectByName('hoistRopeR');
                if (ropeL && ropeR) {
                    ropeL.visible = !hasFourFalls;
                    ropeR.visible = !hasFourFalls;
                    if (!hasFourFalls) {
                        ropeL.scale.set(1, ropeLen, 1);
                        ropeL.position.set(-0.15 + mid.x, mid.y, mid.z);
                        ropeL.quaternion.copy(q);
                        ropeR.scale.set(1, ropeLen, 1);
                        ropeR.position.set(0.15 + mid.x, mid.y, mid.z);
                        ropeR.quaternion.copy(q);
                    }
                }
            };

            if (craneDynamicParts.type === 'gantry') {
                craneDynamicParts.trolleyGroup.position.x = hp.x;
                craneDynamicParts.trolleyGroup.position.z = hp.z;
                updateHoistFalls(craneDynamicParts.girderY);

            } else if (craneDynamicParts.type === 'bridge_gantry') {
                craneDynamicParts.bridgeGroup.position.z = hp.z;
                craneDynamicParts.trolleyGroup.position.x = hp.x;
                craneDynamicParts.trolleyGroup.position.z = hp.z;
                updateHoistFalls(craneDynamicParts.girderY);

            } else if (craneDynamicParts.type === 'slewing_telescopic') {
                const slewOrg = craneDynamicParts.slewOrigin;
                const dx = hp.x - slewOrg.x;
                const dz = hp.z - slewOrg.z;
                const slewAngle = Math.atan2(dx, dz);
                craneDynamicParts.slewGroup.rotation.y = slewAngle;

                const horizFromSlew = Math.hypot(dx, dz);
                const pivotZ = craneDynamicParts.pivotLocal.z; // -0.65
                const horizFromPivot = Math.max(2.5, horizFromSlew - pivotZ);
                const boomLen = craneDynamicParts.boomLen;
                const clampedR = Math.min(boomLen * 0.90, horizFromPivot);
                const tiltFromVert = Math.asin(clampedR / boomLen);
                craneDynamicParts.boomPivot.rotation.x = tiltFromVert;

                // Orient hydraulic luffing cylinder from luffLocal toward boom attachment pin (6.2m along boom)
                if (craneDynamicParts.luffBase && craneDynamicParts.luffRod) {
                    const attachDist = 6.2;
                    const pinLocalY = craneDynamicParts.pivotLocal.y + attachDist * Math.cos(tiltFromVert);
                    const pinLocalZ = craneDynamicParts.pivotLocal.z + attachDist * Math.sin(tiltFromVert);
                    const vy = pinLocalY - craneDynamicParts.luffLocal.y;
                    const vz = pinLocalZ - craneDynamicParts.luffLocal.z;
                    const cylLen = Math.hypot(vy, vz);
                    craneDynamicParts.luffBase.rotation.x = Math.atan2(vz, vy);
                    const rodExt = Math.max(0.5, cylLen - 2.7);
                    craneDynamicParts.luffRod.position.y = 2.7 + rodExt / 2;
                    craneDynamicParts.luffRod.scale.set(1, rodExt / 5.4, 1);
                }

                const tipY = slewOrg.y + craneDynamicParts.pivotLocal.y + boomLen * Math.cos(tiltFromVert);
                updateHoistFalls(tipY);

            } else if (craneDynamicParts.type === 'slewing') {
                const base = craneDynamicParts.basePos;
                const dx = hp.x - base.x;
                const dz = hp.z - base.z;
                const horizDist = Math.hypot(dx, dz);
                craneDynamicParts.slewGroup.rotation.y = Math.atan2(dx, dz);

                const boomLen = craneDynamicParts.boomLen;
                const clampedR = Math.min(boomLen * 0.92, Math.max(2.5, horizDist));
                const tiltFromVert = Math.asin(clampedR / boomLen);
                craneDynamicParts.boomPivot.rotation.x = tiltFromVert;

                const tipY = base.y + boomLen * Math.cos(tiltFromVert);
                updateHoistFalls(tipY);

            } else if (craneDynamicParts.type === 'custom_static') {
                updateHoistFalls(craneDynamicParts.topY);
            }
        }
