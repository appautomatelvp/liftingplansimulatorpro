// @purpose: Cầu nối Rapier3D WASM (CCD, 16 solver iterations, Compound Colliders, Generic/Spherical/Fixed/Rope Joints & Hard Floor Clamp)
import { IPhysicsBackend } from './IPhysicsBackend.js';
import { G_ACCEL } from './Units.js';

let RAPIER = null;

export class RapierBackend extends IPhysicsBackend {
    constructor(options = {}) {
        super();
        this.gravityY = options.gravityY !== undefined ? options.gravityY : -G_ACCEL;
        this.allowSleep = options.allowSleep !== undefined ? options.allowSleep : false;
        this.solverIterations = options.solverIterations !== undefined ? options.solverIterations : 16;
        this.pgsIterations = options.pgsIterations !== undefined ? options.pgsIterations : 4;
        this.maxCcdSubsteps = options.maxCcdSubsteps !== undefined ? options.maxCcdSubsteps : 4;
        this.world = null;
        this.bodies = new Map(); this.colliders = new Map(); this.joints = new Map();
        this.isInitialized = false;
    }

    async init() {
        if (!RAPIER) {
            const rapierModule = await import('@dimforge/rapier3d-compat');
            RAPIER = rapierModule.default || rapierModule;
            await RAPIER.init();
        }
        this.world = new RAPIER.World({ x: 0, y: this.gravityY, z: 0 });
        this.world.numSolverIterations = this.solverIterations;
        this.world.numInternalPgsIterations = this.pgsIterations;
        this.world.maxCcdSubsteps = this.maxCcdSubsteps;
        if (this.world.integrationParameters) {
            this.world.integrationParameters.normalizedAllowedLinearError = 0.001;
        }
        this.isInitialized = true;
    }

    createBody(desc) {
        if (!this.world) throw new Error('RapierBackend not initialized. Call await init() first.');

        let bodyDesc;
        if (desc.type === 'kinematicPosition' || desc.type === 'kinematic') {
            bodyDesc = RAPIER.RigidBodyDesc.kinematicPositionBased();
        } else if (desc.type === 'fixed' || desc.type === 'static') {
            bodyDesc = RAPIER.RigidBodyDesc.fixed();
        } else {
            bodyDesc = RAPIER.RigidBodyDesc.dynamic();
            if (desc.mass !== undefined && typeof bodyDesc.setAdditionalMass === 'function') {
                bodyDesc.setAdditionalMass(desc.mass);
            }
        }

        if (desc.position) {
            bodyDesc.setTranslation(desc.position.x || 0, desc.position.y || 0, desc.position.z || 0);
        }
        if (desc.rotation) {
            bodyDesc.setRotation({
                x: desc.rotation.x || 0,
                y: desc.rotation.y || 0,
                z: desc.rotation.z || 0,
                w: desc.rotation.w !== undefined ? desc.rotation.w : 1
            });
        }

        bodyDesc.setCanSleep(desc.canSleep || false);
        if (desc.ccdEnabled) bodyDesc.setCcdEnabled(true);
        if (desc.linearDamping !== undefined) bodyDesc.setLinearDamping(desc.linearDamping);
        if (desc.angularDamping !== undefined) bodyDesc.setAngularDamping(desc.angularDamping);

        const body = this.world.createRigidBody(bodyDesc);
        body.userData = { id: desc.id, desc };
        this.bodies.set(desc.id, body);
        this.colliders.set(desc.id, []);
        return desc.id;
    }

    setBodyMassAndCoG(bodyId, massKg, comLocal = { x: 0, y: 0, z: 0 }, dims = { l: 2, h: 1.5, w: 1.5 }) {
        const body = this.bodies.get(bodyId);
        if (!body || !body.isDynamic()) return;
        const m = Math.max(0.5, Number(massKg) || 100);
        const l = Math.max(0.1, dims.l || 2), h = Math.max(0.1, dims.h || 1.5), w = Math.max(0.1, dims.w || 1.5);
        const ix = (m / 12) * (h * h + w * w);
        const iy = (m / 12) * (l * l + w * w);
        const iz = (m / 12) * (l * l + h * h);
        body.setAdditionalMassProperties(
            m,
            { x: comLocal.x || 0, y: comLocal.y || 0, z: comLocal.z || 0 },
            { x: ix, y: iy, z: iz },
            { x: 0, y: 0, z: 0, w: 1 },
            true
        );
    }

    addForceAtPoint(bodyId, force, worldPoint) {
        const body = this.bodies.get(bodyId);
        if (!body || !body.isDynamic()) return;
        body.addForceAtPoint({ x: force.x, y: force.y, z: force.z }, { x: worldPoint.x, y: worldPoint.y, z: worldPoint.z }, true);
    }

    resetForces(bodyId) {
        const body = this.bodies.get(bodyId);
        if (!body || !body.isDynamic()) return;
        body.resetForces(true);
        body.resetTorques(true);
    }

    setBodyDamping(bodyId, linearDamping, angularDamping) {
        const body = this.bodies.get(bodyId);
        if (!body || !body.isDynamic()) return;
        if (linearDamping !== undefined) body.setLinearDamping(linearDamping);
        if (angularDamping !== undefined) body.setAngularDamping(angularDamping);
    }

    createImpulseJoint({ id, type = 'spherical', bodyA, bodyB, anchorA = { x: 0, y: 0, z: 0 }, anchorB = { x: 0, y: 0, z: 0 }, axis = { x: 0, y: 0, z: 1 }, maxLength = 1.0, breakForceN = Infinity, contactsEnabled = true }) {
        const bA = this.bodies.get(bodyA), bB = this.bodies.get(bodyB);
        if (!this.world || !bA || !bB) return null;
        const idQ = { x: 0, y: 0, z: 0, w: 1 };
        let data;
        if (type === 'rope') data = RAPIER.JointData.rope(Math.max(0.05, Number(maxLength) || 1.0), anchorA, anchorB);
        else if (type === 'fixed') data = RAPIER.JointData.fixed(anchorA, idQ, anchorB, idQ);
        else if (type === 'revolute') data = RAPIER.JointData.revolute(anchorA, anchorB, axis);
        else if (type === 'generic') data = RAPIER.JointData.generic(anchorA, anchorB, axis, RAPIER.JointAxesMask.LinX | RAPIER.JointAxesMask.LinY | RAPIER.JointAxesMask.LinZ);
        else data = RAPIER.JointData.spherical(anchorA, anchorB);
        const handle = this.world.createImpulseJoint(data, bA, bB, true);
        if (contactsEnabled === false && typeof handle?.setContactsEnabled === 'function') handle.setContactsEnabled(false);
        this.joints.set(id, { handle, meta: { id, type, bodyA, bodyB, anchorA, anchorB, maxLength, breakForceN, broken: false } });
        return id;
    }

    removeImpulseJoint(jointId) {
        const entry = this.joints.get(jointId);
        if (!entry || !this.world) return false;
        this.world.removeImpulseJoint(entry.handle, true);
        entry.meta.broken = true;
        this.joints.delete(jointId);
        return true;
    }

    hasContactBetween(bodyA, bodyB) {
        return this.getContactManifolds(bodyA, bodyB).length > 0;
    }

    getContactManifolds(bodyA, bodyB) {
        const out = [];
        if (!this.world) return out;
        const cA = this.colliders.get(bodyA) || [], cB = this.colliders.get(bodyB) || [];
        const dt = Math.max(1e-5, this.world.timestep || (1 / 60));
        for (const a of cA) {
            for (const b of cB) {
                this.world.contactPair(a, b, (m, flipped) => {
                    const nC = m.numContacts(), nS = m.numSolverContacts();
                    if (nC <= 0 && nS <= 0) return;
                    const n = m.normal(), sgn = flipped ? -1 : 1;
                    let imp = 0, depthM = 0, px = 0, py = 0, pz = 0;
                    for (let i = 0; i < nC; i++) { imp += Math.max(0, m.contactImpulse(i) || 0); depthM = Math.max(depthM, -(m.contactDist(i) || 0)); }
                    if (nS > 0) {
                        for (let i = 0; i < nS; i++) { const pt = m.solverContactPoint(i); px += pt.x; py += pt.y; pz += pt.z; }
                        px /= nS; py /= nS; pz /= nS;
                    } else { const t = a.translation(); px = t.x; py = t.y; pz = t.z; }
                    out.push({ bodyA, bodyB, normal: { x: n.x * sgn, y: n.y * sgn, z: n.z * sgn }, worldPoint: { x: px, y: py, z: pz }, depthM, impulseNs: imp, normalForceN: imp / dt });
                });
            }
        }
        return out;
    }

    addCollider(bodyId, shapeDesc) {
        const body = this.bodies.get(bodyId);
        if (!body) return;

        let colDesc = null;
        if (shapeDesc.type === 'box') {
            const hx = (shapeDesc.hx !== undefined ? shapeDesc.hx : (shapeDesc.width || 1) / 2);
            const hy = (shapeDesc.hy !== undefined ? shapeDesc.hy : (shapeDesc.height || 1) / 2);
            const hz = (shapeDesc.hz !== undefined ? shapeDesc.hz : (shapeDesc.depth || 1) / 2);
            colDesc = RAPIER.ColliderDesc.cuboid(hx, hy, hz);
        } else if (shapeDesc.type === 'sphere') {
            colDesc = RAPIER.ColliderDesc.ball(shapeDesc.radius || 0.5);
        } else if (shapeDesc.type === 'cylinder') {
            colDesc = RAPIER.ColliderDesc.cylinder((shapeDesc.height || 1.0) / 2, shapeDesc.radius || 0.5);
        }

        if (colDesc) {
            if (shapeDesc.density !== undefined && typeof colDesc.setDensity === 'function') colDesc.setDensity(shapeDesc.density);
            else if (body.userData?.desc?.mass !== undefined && typeof colDesc.setDensity === 'function') colDesc.setDensity(0);
            if (shapeDesc.friction !== undefined) colDesc.setFriction(shapeDesc.friction);
            if (shapeDesc.restitution !== undefined) colDesc.setRestitution(shapeDesc.restitution);
            if (shapeDesc.collisionGroups !== undefined && typeof colDesc.setCollisionGroups === 'function') colDesc.setCollisionGroups(shapeDesc.collisionGroups);
            if (shapeDesc.solverGroups !== undefined && typeof colDesc.setSolverGroups === 'function') colDesc.setSolverGroups(shapeDesc.solverGroups);
            if (shapeDesc.offset) colDesc.setTranslation(shapeDesc.offset.x || 0, shapeDesc.offset.y || 0, shapeDesc.offset.z || 0);
            if (shapeDesc.orientation) colDesc.setRotation({ x: shapeDesc.orientation.x || 0, y: shapeDesc.orientation.y || 0, z: shapeDesc.orientation.z || 0, w: shapeDesc.orientation.w !== undefined ? shapeDesc.orientation.w : 1 });
            const collider = this.world.createCollider(colDesc, body);
            const list = this.colliders.get(bodyId) || [];
            list.push(collider);
            this.colliders.set(bodyId, list);
        }
    }

    removeBody(bodyId) {
        const body = this.bodies.get(bodyId);
        if (body && this.world) { this.world.removeRigidBody(body); this.bodies.delete(bodyId); this.colliders.delete(bodyId); }
    }

    wakeUp(bodyId) {
        const body = this.bodies.get(bodyId);
        if (body) body.wakeUp(true);
    }

    applyImpulseAtPoint(bodyId, impulse, worldPoint) {
        const body = this.bodies.get(bodyId);
        if (!body || !body.isDynamic()) return;
        body.applyImpulseAtPoint({ x: impulse.x, y: impulse.y, z: impulse.z }, { x: worldPoint.x, y: worldPoint.y, z: worldPoint.z }, true);
    }

    setBodyTranslation(bodyId, pos) {
        const body = this.bodies.get(bodyId);
        if (body && pos) body.setTranslation({ x: pos.x, y: pos.y, z: pos.z }, true);
    }
    setBodyVelocity(bodyId, linvel, angvel = null) {
        const body = this.bodies.get(bodyId);
        if (!body || !body.isDynamic()) return;
        if (linvel) body.setLinvel({ x: linvel.x, y: linvel.y, z: linvel.z }, true);
        if (angvel) body.setAngvel({ x: angvel.x, y: angvel.y, z: angvel.z }, true);
    }
    setKinematicTarget(bodyId, position, quaternion) {
        const body = this.bodies.get(bodyId);
        if (!body) return;
        if (position) body.setNextKinematicTranslation({ x: position.x, y: position.y, z: position.z });
        if (quaternion) body.setNextKinematicRotation({ x: quaternion.x, y: quaternion.y, z: quaternion.z, w: quaternion.w });
    }

    step(h) {
        if (this.world) { this.world.timestep = h; this.world.step(); }
    }

    getTransform(bodyId) {
        const body = this.bodies.get(bodyId);
        if (!body) return { position: { x: 0, y: 0, z: 0 }, quaternion: { x: 0, y: 0, z: 0, w: 1 }, linvel: { x: 0, y: 0, z: 0 }, angvel: { x: 0, y: 0, z: 0 } };
        const t = body.translation(), r = body.rotation(), lv = body.linvel(), av = body.angvel();
        return {
            position: { x: t.x, y: t.y, z: t.z }, quaternion: { x: r.x, y: r.y, z: r.z, w: r.w },
            linvel: { x: lv.x, y: lv.y, z: lv.z }, angvel: { x: av.x, y: av.y, z: av.z }
        };
    }

    dispose() {
        if (this.world) { this.world.free(); this.world = null; }
        this.bodies.clear(); this.colliders.clear(); this.joints.clear();
    }
}
