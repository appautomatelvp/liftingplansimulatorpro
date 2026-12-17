import * as THREE_NS from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { OBJExporter } from 'three/examples/jsm/exporters/OBJExporter.js';
import * as CANNON from 'cannon-es';
import * as CAE from '../core/index.js';
import * as GFX from '../graphics/index.js';
import * as RIG from '../rigging/index.js';
import { CableDynamicsXPBD } from '../rigging/CableDynamicsXPBD.js';
import { createRuntime } from './createRuntime.js';
import { attachSimBundle } from 'virtual:lifting-sim';
import { createPhysicsPort } from '../sim/physics/port.js';
import { installCommandBus } from './commands/index.js';
import { createScenarioRuntime } from './scenarios/ScenarioRuntime.js';
import { initCompactHudController } from '../ui/CompactHudController.js';
import { initHookEnvelopeBridge } from '../ui/HookEnvelopeUiController.js';
import { initHitchAndPlaybookUi } from '../ui/HitchAndPlaybookUiController.js';
import { initLiftMissionUi } from '../ui/LiftMissionUiController.js';
import { initTransportScenarioPanel } from '../ui/TransportScenarioPanel.js';
import { initDualHookUi } from '../ui/DualHookUiController.js';
import { initIsoContainerSelectorUi } from '../ui/IsoContainerSelectorUi.js';
import { initAppAnatomyInspectorBridge } from '../ui/ContainerAnatomyAppBridge.js';
import { initUnifiedPopupOverhaulController } from '../ui/UnifiedPopupOverhaulController.js';
import { initFiveTabFlowEnhancer } from '../ui/FiveTabFlowEnhancer.js';
import { initRiggingEquipmentSvgCards } from '../ui/RiggingEquipmentSvg.js';
import { initVisualPlanStackSvgEnhancer } from '../ui/VisualPlanStackSvg.js';
import { initAaaPostAndHdriRig } from '../graphics/AaaPostAndHdriRig.js';
import { initSmartRiggingDockController } from '../ui/SmartRiggingDockController.js';
import { initTrailerTwistlockQuickBar } from '../ui/TrailerTwistlockQuickBar.js';
import { initFailureLabQuickPopover } from '../ui/FailureLabQuickPopover.js';
import { initContextualControlConsolidator } from '../ui/ContextualControlConsolidator.js';
import { initTabVisualPolishV9 } from '../ui/TabVisualPolishV9.js';
import { initUserGuideModal } from '../ui/UserGuideModalController.js';
import { initContainerSpanSafetyNoticeUi } from '../ui/ContainerSpanSafetyNoticeUi.js';
import { installPdfExportOrchestrator } from '../ui/LiftPlanExportOrchestrator.js';
import '../styles/tactical_ui_v9.css';
import '../styles/tactical_loading_overlay.css';
import { getGlobalCompactLoader } from '../ui/TacticalLoadingController.js';
import { getOrCreateImpactVfxPool } from '../graphics/vfx/InstancedImpactSmokeAndSparksPool.js';
import { mountBootShaderPrewarmDummies } from '../graphics/GlbShaderSignatureUnifier.js';
import { initRandomScenarioSandboxPanel } from '../ui/RandomScenarioSandboxPanel.js';
import { initVisualContrastPopover } from '../ui/VisualContrastPopover.js';
import { applySubtleFeatureEdges } from '../sim/scene/CadEdgesAndStudioEnv.js';
import { installDemoModeController } from '../ui/demo/index.js';
import { installAaaSceneRealityWatchdog } from '../debug/AaaSceneRealityWatchdog.js';
import { initStructuredDestructionCoordinator } from '../rigging/destruction/index.js';

/**
 * Application boot — wires dependencies, creates runtime, attaches sim bundle,
 * PhysicsPort, command bus, and scenario runtime.
 */
export function bootApp(options = {}) {
  const THREE = Object.assign({}, THREE_NS);
  THREE.OrbitControls = OrbitControls;
  THREE.GLTFLoader = GLTFLoader;
  THREE.OBJExporter = OBJExporter;

  window.CANNON = CANNON;
  window.CAE = CAE;
  window.GFX = Object.assign({}, GFX, { applySubtleFeatureEdges });
  window.RIG = RIG;
  initHookEnvelopeBridge();

  const runtime = createRuntime({
    THREE,
    CANNON,
    CAE,
    GFX,
    RIG,
    flags: options.flags
  });

  window.__LIFTING_RUNTIME__ = runtime;

  const bootLoader = typeof document !== 'undefined' ? getGlobalCompactLoader(document) : null;
  bootLoader?.begin({ delayMs: 120, phaseKey: 'decode' });
  const api = attachSimBundle({
    THREE,
    CANNON,
    CAE,
    GFX,
    RIG,
    XPBDCableDynamics: CableDynamicsXPBD,
    runtime,
    autoBoot: options.autoBoot !== false
  });

  runtime.api = api;
  runtime.state = api?.getState?.() ?? runtime.state;
  runtime.phy = api?.getPhy?.() ?? runtime.phy;

  const port = createPhysicsPort(runtime);
  runtime.physicsPort = port;

  const scenarios = createScenarioRuntime(runtime, port);
  runtime.scenarios = scenarios;

  const commands = installCommandBus(runtime, port, {
    loadScenario: (id) => scenarios.load(id)
  });
  runtime.commands = commands;

  if (typeof document !== 'undefined') {
    runtime.compactHud = initCompactHudController(document, window);
    runtime.hitchPlaybookUi = initHitchAndPlaybookUi(document, window);
    runtime.liftMissionUi = initLiftMissionUi(document, window);
    runtime.transportPanel = initTransportScenarioPanel(document, window);
    runtime.dualHookUi = initDualHookUi(document, window);
    runtime.isoContainerUi = initIsoContainerSelectorUi(document, window);
    runtime.anatomyInspector = initAppAnatomyInspectorBridge(document, window);
    runtime.unifiedPopups = initUnifiedPopupOverhaulController(document, window);
    runtime.fiveTabFlow = initFiveTabFlowEnhancer(document, window);
    runtime.riggingSvgCards = initRiggingEquipmentSvgCards(document, window);
    runtime.planStackSvg = initVisualPlanStackSvgEnhancer(document, window);
    runtime.aaaGraphics = initAaaPostAndHdriRig(window, document);
    runtime.smartDock = initSmartRiggingDockController(document, window);
    runtime.trailerQuickBar = initTrailerTwistlockQuickBar(document, window);
    runtime.randomSandboxUi = initRandomScenarioSandboxPanel(document, window);
    runtime.contrastUi = initVisualContrastPopover(document, window);
    runtime.demo = installDemoModeController({ runtime, doc: document, win: window });
    runtime.aaaWatchdog = installAaaSceneRealityWatchdog({ runtime, win: window, THREE });
    runtime.destructionFx = initStructuredDestructionCoordinator({ runtime, win: window });
    runtime.failureLab = initFailureLabQuickPopover(document, window);
    runtime.uiConsolidator = initContextualControlConsolidator(document, window);
    runtime.tabPolishV9 = initTabVisualPolishV9(document, window);
    runtime.containerSpanSafety = initContainerSpanSafetyNoticeUi(document, window);
    runtime.userGuide = initUserGuideModal(document, window);
    runtime.pdfOrchestrator = installPdfExportOrchestrator(window);
    bootLoader?.setPhase('pbr', 86);
    const sr = window.sceneRenderer;
    const vfxPool = getOrCreateImpactVfxPool(sr?.scene);
    const cleanPrewarm = mountBootShaderPrewarmDummies(THREE, sr?.scene, sr?.camera);
    vfxPool?.armBootPrewarm?.(true);
    try { sr?.render?.(1 / 60, { force: true }); } catch (_) {}
    vfxPool?.armBootPrewarm?.(false);
    cleanPrewarm?.();
  }

  bootLoader?.finish();
  runtime.emit('app:booted', { runtime });
  return runtime;
}
