// @purpose: Mặt tiền mỏng nối 12 module khởi tạo cảnh 3D, vật liệu PBR, cần cẩu 3D và động học cần (Strangler Fig Wave 9)
/**
 * scene — part of the lifting simulator (strangler Wave 9).
 * Shared scope via assemble; all implementations live under src/sim/scene/*.js via GFX.SceneModules.
 */
        const craneVehicleCache = new Map();
        let groundAngleBadgeTexture = null;
        let groundAngleBadgeCanvas = null;
        let groundAngleParts = {};
        let containerHomePadGroup = null;

        const _sceneDeps = {
            get THREE() { return THREE; },
            get GFX() { return typeof GFX !== 'undefined' ? GFX : null; },
            get state() { return state; },
            get phy() { return phy; },
            get MATS() { return MATS; },
            get L() { return L; },
            get pbrFactory() { return pbrFactory; }, set pbrFactory(v) { pbrFactory = v; },
            get cadEdgeObjects() { return cadEdgeObjects; }, set cadEdgeObjects(v) { cadEdgeObjects = v; },
            get scene() { return scene; }, set scene(v) { scene = v; },
            get camera() { return camera; }, set camera(v) { camera = v; },
            get sceneRenderer() { return sceneRenderer; }, set sceneRenderer(v) { sceneRenderer = v; },
            get renderer() { return renderer; }, set renderer(v) { renderer = v; },
            get envManager() { return envManager; }, set envManager(v) { envManager = v; },
            get keyLight() { return keyLight; }, set keyLight(v) { keyLight = v; },
            get fillLight() { return fillLight; }, set fillLight(v) { fillLight = v; },
            get controls() { return controls; }, set controls(v) { controls = v; },
            set prevFollowWorldPos(v) { if (typeof prevFollowWorldPos !== 'undefined') prevFollowWorldPos = v; },
            get cameraFollowMarker() { return cameraFollowMarker; }, set cameraFollowMarker(v) { cameraFollowMarker = v; },
            get floorMesh() { return floorMesh; }, set floorMesh(v) { floorMesh = v; },
            get gridHelper() { return gridHelper; }, set gridHelper(v) { gridHelper = v; },
            get envDressing() { return envDressing; }, set envDressing(v) { envDressing = v; },
            get waterMesh() { return waterMesh; }, set waterMesh(v) { waterMesh = v; },
            get dunnageGroup() { return typeof dunnageGroup !== 'undefined' ? dunnageGroup : null; }, set dunnageGroup(v) { dunnageGroup = v; },
            get craneVehicleGroup() { return typeof craneVehicleGroup !== 'undefined' ? craneVehicleGroup : null; }, set craneVehicleGroup(v) { craneVehicleGroup = v; },
            get craneDynamicParts() { return craneDynamicParts; }, set craneDynamicParts(v) { craneDynamicParts = v; },
            get raycaster() { return raycaster; }, set raycaster(v) { raycaster = v; },
            get mouse() { return mouse; }, set mouse(v) { mouse = v; },
            get dragPlane() { return dragPlane; }, set dragPlane(v) { dragPlane = v; },
            get pullCompassGroup() { return pullCompassGroup; }, set pullCompassGroup(v) { pullCompassGroup = v; },
            get pullDirectionArrow() { return pullDirectionArrow; }, set pullDirectionArrow(v) { pullDirectionArrow = v; },
            get cargoGroundAngleGroup() { return cargoGroundAngleGroup; }, set cargoGroundAngleGroup(v) { cargoGroundAngleGroup = v; },
            get cargoYawGizmoHandle() { return cargoYawGizmoHandle; }, set cargoYawGizmoHandle(v) { cargoYawGizmoHandle = v; },
            get hookAssemblyGroup() { return hookAssemblyGroup; },
            get customCraneMeshes() { return customCraneMeshes; },
            get craneVehicleCache() { return craneVehicleCache; },
            get containerHomePadGroup() { return containerHomePadGroup; }, set containerHomePadGroup(v) { containerHomePadGroup = v; },
            get groundAngleBadgeTexture() { return groundAngleBadgeTexture; }, set groundAngleBadgeTexture(v) { groundAngleBadgeTexture = v; },
            get groundAngleBadgeCanvas() { return groundAngleBadgeCanvas; }, set groundAngleBadgeCanvas(v) { groundAngleBadgeCanvas = v; },
            get groundAngleParts() { return groundAngleParts; }, set groundAngleParts(v) { groundAngleParts = v; },
            get rebuildDunnageBlocks() { return typeof rebuildDunnageBlocks === 'function' ? rebuildDunnageBlocks : null; },
            get onPointerDown() { return onPointerDown; },
            get onPointerMove() { return onPointerMove; },
            get onPointerUp() { return onPointerUp; },
            get onWindowResize() { return onWindowResize; },
            get buildWorld() { return buildWorld; },
            get createTelescopicBoomMesh() { return createTelescopicBoomMesh; },
            get createLatticeBoomMesh() { return createLatticeBoomMesh; },
            get buildPullDirectionCompass3D() { return buildPullDirectionCompass3D; },
            get updateContainerHomePadMarks() { return updateContainerHomePadMarks; },
            get makeAxisTagTexture() { return makeAxisTagTexture; },
            get getGroundAngleBadgeTexture() { return getGroundAngleBadgeTexture; },
            get buildCargoGroundAngleIndicator3D() { return buildCargoGroundAngleIndicator3D; },
            get updateCargoGroundAngleIndicator3D() { return updateCargoGroundAngleIndicator3D; }
        };

        const SCENE_LABELS = GFX.SceneModules.SCENE_LABELS;
        const GROUND_LABELS = GFX.SceneModules.GROUND_LABELS;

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
        function buildWorld() { return GFX.SceneModules.buildWorld(_sceneDeps); }
        function buildCraneVehicle() { return GFX.SceneModules.buildCraneVehicle(_sceneDeps); }
        function warmUpCraneModels() { return GFX.SceneModules.warmUpCraneModels(_sceneDeps); }
        function createTelescopicBoomMesh(boomLen, mat) { return GFX.SceneModules.createTelescopicBoomMesh(boomLen, mat, _sceneDeps); }
        function buildPullDirectionCompass3D() { return GFX.SceneModules.buildPullDirectionCompass3D(_sceneDeps); }
        function isContainerFamilyCargo(type) { return GFX.SceneModules.isContainerFamilyCargo(type, state); }
        function invalidateContainerHomePad() { return GFX.SceneModules.invalidateContainerHomePad(_sceneDeps); }
        function ensureContainerHomePadGroup() { return GFX.SceneModules.ensureContainerHomePadGroup(_sceneDeps); }
        function updateContainerHomePadMarks() { return GFX.SceneModules.updateContainerHomePadMarks(_sceneDeps); }
        function makeAxisTagTexture(text, color, bgColor = 'rgba(15, 23, 42, 0.94)') { return GFX.SceneModules.makeAxisTagTexture(text, color, bgColor, THREE); }
        function getGroundAngleBadgeTexture(angleDeg) { return GFX.SceneModules.getGroundAngleBadgeTexture(angleDeg, _sceneDeps); }
        function buildCargoGroundAngleIndicator3D() { return GFX.SceneModules.buildCargoGroundAngleIndicator3D(_sceneDeps); }
        function updateCargoGroundAngleIndicator3D() { return GFX.SceneModules.updateCargoGroundAngleIndicator3D(_sceneDeps); }
        function createLatticeBoomMesh(boomLen, width, mat) { return GFX.SceneModules.createLatticeBoomMesh(boomLen, width, mat, _sceneDeps); }
        function updateCraneKinematics() { return GFX.SceneModules.updateCraneKinematics(_sceneDeps); }

        if (typeof window !== 'undefined' && typeof document !== 'undefined') {
            if ('requestIdleCallback' in window) {
                window.requestIdleCallback(() => warmUpCraneModels(), { timeout: 2000 });
            } else if (typeof window.addEventListener === 'function') {
                window.addEventListener('load', () => setTimeout(warmUpCraneModels, 800));
            }
        }
