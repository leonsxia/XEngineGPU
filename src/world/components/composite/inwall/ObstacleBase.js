import { Group, MathUtils, Vector3, Layers, Quaternion } from 'three';
import { createOBBPlane } from '../../physics/collisionHelper';
import { ObstacleMoveable } from '../../movement/ObstacleMoveable';
import { violetBlue } from '../../basic/colorBase';
import { CAMERA_RAY_LAYER, PLAYER_CAMERA_RAY_LAYER, FRONT_TRIGGER_LAYER, BACK_TRIGGER_LAYER, LEFT_TRIGGER_LAYER, RIGHT_TRIGGER_LAYER, FRONT_FACE_LAYER, BACK_FACE_LAYER, LEFT_FACE_LAYER, RIGHT_FACE_LAYER, PLAYER_CAMERA_TRANSPARENT_LAYER, TOFU_AIM_LAYER, TOFU_FOCUS_LAYER, BOX_GEOMETRY, PHYSICS_TYPES } from '../../utils/constants';
import { getVisibleMeshes } from '../../utils/objectHelper';
import { Logger } from '../../../systems/Logger';
import { BasicObject } from '../../basic/BasicObject';
import { GeometryDesc, MeshDesc } from '../../Models';
import { GLOBALS } from '../../../systems/globals';
import { EffectMaterialTypes } from '../../effects/EffectMaterials';

const frontTriggerLayer = new Layers();
const backTriggerLayer = new Layers();
const leftTriggerLayer = new Layers();
const rightTriggerLayer = new Layers();

frontTriggerLayer.set(FRONT_TRIGGER_LAYER);
backTriggerLayer.set(BACK_TRIGGER_LAYER);
leftTriggerLayer.set(LEFT_TRIGGER_LAYER);
rightTriggerLayer.set(RIGHT_TRIGGER_LAYER);

const frontFaceLayer = new Layers();
const backFaceLayer = new Layers();
const leftFaceLayer = new Layers();
const rightFaceLayer = new Layers();

frontFaceLayer.set(FRONT_FACE_LAYER);
backFaceLayer.set(BACK_FACE_LAYER);
leftFaceLayer.set(LEFT_FACE_LAYER);
rightFaceLayer.set(RIGHT_FACE_LAYER);

const DEBUG = false;

const _v1 = new Vector3();
const _v2 = new Vector3();
const _q1 = new Quaternion();

class ObstacleBase extends ObstacleMoveable {

    isObstacleBase = true;

    canBeIgnored = false;
    isSimplePhysics = GLOBALS.CURRENT_PHYSICS === PHYSICS_TYPES.SIMPLE;

    name = '';
    box;
    group;
    gltf;

    _scale = [1, 1, 1];

    #triWidthPercentage = .6;
    #triHeightPercentage = .85;

    walls = [];
    topOBBs = [];
    bottomOBBs = [];
    triggers = [];

    cObjects = [];
    
    _frontTrigger;
    _backTrigger;
    _leftTrigger;
    _rightTrigger;

    // set to false, will not add to room obstacles, so the physics engine will ignore this object.
    isObstacle = false;
    // set four vetical face to OBBPlane, so it can iteract with other object or player
    enableWallOBBs = false;
    // set this obstacle is climable by player
    climbable = false;
    // set this obstacle can be pushed by player
    movable = false;    

    pushable = false;
    draggable = false;

    specs;

    effectMaterials = [];

    #logger = new Logger(DEBUG, 'ObstacleBase')

    constructor(specs) {

        super();
        
        this.specs = specs;

        const { name, density = .5 } = specs;
        const { isObstacle = false, enableWallOBBs = false, climbable = false, movable = false, pushable = false, draggable = false } = specs;
        const { canBeIgnored = false } = specs;

        this.name = name;
        this.isObstacle = isObstacle;
        this.enableWallOBBs = enableWallOBBs;
        this.climbable = climbable;
        this.movable = movable;
        this.pushable = pushable;
        this.draggable = draggable;
        this.group = new Group();
        this.group.name = name;
        this.group.isInwallObject = true;
        this.group.father = this;

        this.density = density;

        this.canBeIgnored = canBeIgnored;

    }

    get position() {

        return this.group.position;

    }

    get rotation() {

        return this.group.rotation;

    }

    get width() {

        return this.box ? this.box.width : 0;

    }

    get height() {

        return this.box ? this.box.height : 0;

    }

    get depth() {

        return this.box ? this.box.depth : 0;

    }

    get volume() {

        return this.width * this.height * this.depth;

    }

    get weight() {

        return this.volume * this.density;

    }

    getWorldPosition(target) {

        return this.group.getWorldPosition(target);

    }

    get bottomY() {

        this.group.getWorldPosition(_v1);

        return _v1.y - this.height * .5;

    }

    get topY() {

        this.group.getWorldPosition(_v1);

        return _v1.y + this.height * .5;

    }

    get scaleX() {

        return this._scale[0];

    }

    set scaleX(x) {

        this._scale[0] = x;

        this.update();

    }

    get scaleY() {

        return this._scale[1];

    }

    set scaleY(y) {

        this._scale[1] = y;

        this.update();

    }

    get scaleZ() {

        return this._scale[2];

    }

    set scaleZ(z) {

        this._scale[2] = z;

        this.update();

    }

    get scale() {

        return this._scale;

    }

    set scale(val) {

        this._scale = new Array(...val);

        this.update();

    }

    // this should be inherited and implemented by child class
    update() { }

    getWalls() {

        let walls = [];

        this.cObjects.forEach(obj => walls.push(...obj.walls));

        return walls;

    }

    getTopOBBs() {

        let tops = [];

        this.cObjects.forEach(obj => tops.push(...obj.topOBBs));

        return tops;

    }

    getBottomOBBs() {

        let bottoms = [];

        this.cObjects.forEach(obj => bottoms.push(...obj.bottomOBBs));

        return bottoms;
    }

    addCObjects() {

        this.cObjects.forEach(obj => {

            this.group.add(obj.group);
            obj.father = this;

        });

        return this;

    }

    bindCObjectEvents(obj) {

        const listener = (event) => {

            this.#logger.func = 'bindCObjectEvents';
            this.#logger.log(`${obj.name}: ${event.message}`);
            obj.setLayers(CAMERA_RAY_LAYER);
            obj.setLayers(PLAYER_CAMERA_RAY_LAYER);
            obj.setLayers(PLAYER_CAMERA_TRANSPARENT_LAYER);

        }
        const type = 'visibleChanged';

        obj.addEventListener(type, listener);
        
    }

    bindBasicObjectEvents(obj) {
        
        const listener = (event) => {

            this.#logger.func = 'bindBasicObjectEvents';
            this.#logger.log(`${obj.name}: ${event.message}`);
            obj.setLayers(CAMERA_RAY_LAYER);
            obj.setLayers(PLAYER_CAMERA_RAY_LAYER);
            if (!this.specs.ignoreAimTest) obj.setLayers(TOFU_AIM_LAYER);
            if (!this.specs.ignoreFocusTest) obj.setLayers(TOFU_FOCUS_LAYER);
            
            const { transparent = false } = obj.specs;

            if (transparent) {

                obj.setLayers(PLAYER_CAMERA_TRANSPARENT_LAYER);

            }

        }
        const type = 'visibleChanged';

        obj.addEventListener(type, listener);

    }

    bindGLTFEvents(gltf = this.gltf) {

        if (!gltf) return;

        const type = 'visibleChanged';
        const listener = (event) => {

            this.#logger.func = 'bindGLTFEvents';
            this.#logger.log(`${gltf.name}: ${event.message}`);
            gltf.setLayers(CAMERA_RAY_LAYER);
            if (!this.specs.ignoreTPC) gltf.setLayers(PLAYER_CAMERA_RAY_LAYER);

            const { transparent = false } = this.specs;
            if (transparent) {

                gltf.setLayers(PLAYER_CAMERA_TRANSPARENT_LAYER);

            }

            gltf.setLayers(TOFU_AIM_LAYER);
            gltf.setLayers(TOFU_FOCUS_LAYER);

        };

        gltf.addEventListener(type, listener);
        gltf.visible = true;

    }

    setPickLayers() {

        const meshes = getVisibleMeshes(this.group).filter(m => m.father instanceof BasicObject);

        for (let i = 0, il = meshes.length; i < il; i++) {

            const m = meshes[i];

            this.bindBasicObjectEvents(m.father);

            m.father.visible = true;

        }

        this.bindGLTFEvents();

    }

    setCanBeIgnored() {

        const meshes = getVisibleMeshes(this.group).filter(m => m.father instanceof BasicObject);

        for (let i = 0, il = meshes.length; i < il; i++) {

            const m = meshes[i];
            m.father.canBeIgnored = this.canBeIgnored;

        }

        if (this.gltf) {

            this.gltf.setCanBeIgnored(this.canBeIgnored);

        }

    }

    setCObjectsVisible(show) {

        this.cObjects.forEach(obj => {
            
            this.bindCObjectEvents(obj);

            obj.setVisible(show);
        
        });

        return this;

    }

    setTriggers() {

        const { name, movable = false, pushable = false, draggable = false } = this.specs;

        if (movable && (pushable || draggable)) {

            const width = this.box.geometry.parameters.width;
            const height = this.box.geometry.parameters.height;
            const depth = this.box.geometry.parameters.depth;

            const triggerSpecs = { width: width * this.#triWidthPercentage, height: height * this.#triHeightPercentage, color: violetBlue };

            const frontTrigger = this._frontTrigger = createOBBPlane(triggerSpecs, `${name}_front_trigger`, [0, 0, depth * .5], [0, 0, 0], false, false );
            const backTrigger = this._backTrigger = createOBBPlane(triggerSpecs, `${name}_back_trigger`, [0, 0, - depth * .5], [0, Math.PI, 0], false, false);
            const leftTrigger = this._leftTrigger = createOBBPlane(triggerSpecs, `${name}_left_trigger`, [width * .5, 0, 0], [0, Math.PI * .5, 0], false, false);
            const rightTrigger = this._rightTrigger = createOBBPlane(triggerSpecs, `${name}_right_trigger`, [- width * .5, 0, 0], [0, - Math.PI * .5, 0], false, false);

            frontTrigger.setLayer(FRONT_TRIGGER_LAYER);
            backTrigger.setLayer(BACK_TRIGGER_LAYER);
            leftTrigger.setLayer(LEFT_TRIGGER_LAYER);
            rightTrigger.setLayer(RIGHT_TRIGGER_LAYER);

            this.triggers = [frontTrigger, backTrigger, leftTrigger, rightTrigger];

            this.group.add(
                frontTrigger.mesh,
                backTrigger.mesh,
                leftTrigger.mesh,
                rightTrigger.mesh
            );

            this.setTriggerVisible(false);

        }

    }

    updateTriggers() {

        const { movable = false, pushable = false, draggable = false } = this.specs;

        if (this.triggers.length === 0 || !movable || !(pushable || draggable)) return;

        const ZOffset = this.depth / 2;
        const XOffset = this.width / 2;

        this._frontTrigger.setScale([this.scale[0], this.scale[1], 1]).setPosition([0, 0, ZOffset]);
        this._backTrigger.setScale([this.scale[0], this.scale[1], 1]).setPosition([0, 0, - ZOffset]);
        this._leftTrigger.setScale([this.scale[2], this.scale[1], 1]).setPosition([XOffset, 0, 0]);
        this._rightTrigger.setScale([this.scale[2], this.scale[1], 1]).setPosition([- XOffset, 0, 0]);
        
    }

    testFrontTrigger(trigger) {

        if (frontTriggerLayer.test(trigger.layers)) {

            return true;

        }

        return false;

    }

    testBackTrigger(trigger) {

        if (backTriggerLayer.test(trigger.layers)) {

            return true;
            
        }

        return false;

    }

    testLeftTrigger(trigger) {

        if (leftTriggerLayer.test(trigger.layers)) {

            return true;

        }

        return false;

    }

    testRightTrigger(trigger) {

        if (rightTriggerLayer.test(trigger.layers)) {

            return true;

        }

        return false;

    }

    testFrontFace(face) {

        if (frontFaceLayer.test(face.layers)) {

            return true;

        }

        return false;

    }

    testBackFace(face) {

        if (backFaceLayer.test(face.layers)) {

            return true;
            
        }

        return false;

    }

    testLeftFace(face) {

        if (leftFaceLayer.test(face.layers)) {

            return true;

        }

        return false;

    }

    testRightFace(face) {

        if (rightFaceLayer.test(face.layers)) {

            return true;

        }

        return false;

    }

    setPosition(pos) {

        this.group.position.set(...pos);

        return this;

    }

    setRotation(rot) {

        this.group.rotation.set(...rot);

        return this;

    }

    setRotationX(x) {

        this.group.rotation.x = x;

        return this;

    }

    setRotationY(y) {

        this.group.rotation.y = y;

        return this;

    }

    setRotationZ(z) {

        this.group.rotation.z = z;

        return this;

    }

    get rotationX() {

        return this.group.rotation.x;

    }

    get rotationXDegree() {

        return MathUtils.radToDeg(this.rotationX);

    }

    set rotationXDegree(value) {

        this.setRotationX(MathUtils.degToRad(value));

    }

    get rotationY() {

        return this.group.rotation.y;

    }

    get rotationYDegree() {

        return MathUtils.radToDeg(this.rotationY);

    }

    set rotationYDegree(value) {

        this.setRotationY(MathUtils.degToRad(value));

    }

    get rotationZ() {

        return this.group.rotation.z;

    }

    get rotationZDegree() {

        return MathUtils.radToDeg(this.rotationZ);

    }

    set rotationZDegree(value) {

        this.setRotationZ(MathUtils.degToRad(value));

    }

    get roughness() {

        return this.specs.roughness ?? 1;

    }

    set roughness(val) {

        const meshes = [];
        this.group.traverse(m => m.father instanceof BasicObject && meshes.push(m));
        for (let i = 0, il = meshes.length; i < il; i++) {

            const mesh = meshes[i];
            if (Array.isArray(mesh.material)) {

                for (let j = 0, jl = mesh.material.length; j < jl; j++) {

                    const mat = mesh.material[j];
                    if (mat.isMeshStandardMaterial) {

                        mat.roughness = val;

                    }

                }

            } else if (mesh.material.isMeshStandardMaterial) {

                mesh.material.roughness = val;

            }

        }
        this.specs.roughness = val;

    }

    get metalness() {

        return this.specs.metalness ?? 0;

    }

    set metalness(val) {

        const meshes = [];
        this.group.traverse(m => m.father instanceof BasicObject && meshes.push(m));
        for (let i = 0, il = meshes.length; i < il; i++) {

            const mesh = meshes[i];
            if (Array.isArray(mesh.material)) {

                for (let j = 0, jl = mesh.material.length; j < jl; j++) {

                    const mat = mesh.material[j];
                    if (mat.isMeshStandardMaterial) {

                        mat.metalness = val;

                    }

                }

            } else if (mesh.material.isMeshStandardMaterial) {

                mesh.material.metalness = val;

            }

        }
        this.specs.metalness = val;

    }

    get hasEffectMaterials() {

        return this.specs.effectMaterial !== undefined;

    }

    // can be implemented by children
    setEffectMaterials() {

        for (const wall of this.walls) {

            if (wall.material.isEffectMaterial) this.effectMaterials.push(wall.material);

        }

        for (const topBottom of this.topOBBs.concat(this.bottomOBBs, this.tops, this.bottoms)) {

            if (topBottom.material.isEffectMaterial) this.effectMaterials.push(topBottom.material);

        }

    }

    // can be implemented by children
    updateEffectMaterials() {}

    setPlaneVisible(show) {

        this.walls.forEach(w => w.visible = show);

        this.topOBBs.forEach(t => t.visible = show);

        this.bottomOBBs.forEach(b => b.visible = show);

    }

    setTriggerVisible(show) {

        this.triggers.forEach(tri => tri.visible = show);

    }

    makePlaneConfig(specs) {
        
        const { height, matName, customMat = false, map, normalMap } = specs;
        const { baseSize = height, mapRatio, transparent = false, noRepeat = false } = this.specs;
        const { roughness = 1, metalness = 0 } = this.specs;
        const { effectMaterial } = this.specs;

        specs.mapRatio = mapRatio;
        specs.baseSize = baseSize;
        specs.transparent = transparent;
        specs.noRepeat = noRepeat;
        specs.roughness = roughness;
        specs.metalness = metalness;

        if (customMat && effectMaterial) {

            if (effectMaterial.type === EffectMaterialTypes.MutatedSkinMaterial && map && normalMap) {

                specs.effectMaterial = Object.assign(
                    {
                        name: matName,
                        roughness,
                        metalness
                    },
                    effectMaterial
                );

            }

        }

        return specs;

    }

    updateOBBs(needUpdateMatrixWorld = true, needUpdateWalls = true, needUpdateTopBottom = true) {

        if (needUpdateWalls) {

            for (let i = 0, il = this.walls.length; i < il; i++) {
            
                const w = this.walls[i];

                w.updateRay(needUpdateMatrixWorld);

                if (w.isOBB) {

                    w.updateOBB(false);

                }

            }
        }

        if (needUpdateTopBottom) {

            const topBottoms = this.topOBBs.concat(this.bottomOBBs);

            for (let i = 0, il = topBottoms.length; i < il; i++) {

                const obb = topBottoms[i];

                obb.updateOBB(needUpdateMatrixWorld);

            }

        }

        for (let i = 0, il = this.triggers.length; i < il; i++) {

            const tri = this.triggers[i];

            tri.updateOBB(needUpdateMatrixWorld);

        }

        this.box?.updateOBB(needUpdateMatrixWorld);

    }

    get obbPlanes() {

        return this.walls.filter(w => w.isOBB).concat(...this.topOBBs, ...this.bottomOBBs);

    }

    intersectsOBB(obb) {

        let result = false;

        if (this.isPickableItem) {

            result = this.box.obb.intersectsOBB(obb);

        } else {

            for (let i = 0; i < this.obbPlanes.length; i++) {

                const plane = this.obbPlanes[i];

                if (plane.obb.intersectsOBB(obb)) {

                    result = true;
                    break;

                }

            }

        }

        return result;

        // return this.box.obb.intersectsOBB(obb);

    }

    intersects(plane) {

        let result = false;

        if (plane.isOBB) {

            result = this.intersectsOBB(plane.obb);

        }

        return result;

    }

    setModelVisible(show) {

        if (this.gltf) {

            this.gltf.visible = show;

        } else if (this.isHexCylinderPillar) {

            this.cylinder.visible = show;
            
        } else if (this.isLadder) {
            
            this.ladderItem.visible = show;

        }

    }

    tickFall(delta) {

        this.fallingTick({ delta, obstacle: this });

        this.updateOBBs();

    }

    onGround() {

        this.onGroundTick({ floor: this.hittingGround, obstacle: this });
        
        this.updateOBBs();
        
    }

    onSlope(type = 'normal') {

        const result = this.onSlopeTick({ obstacle: this, type });

        this.updateOBBs();

        return result;

    }

    onLandPointsAdjust(points) {

        this.setOnLandPoint({ points, obstacle: this });

        this.updateOBBs();

    }

    onWater() {

        this.onWaterWithAnimeTick({ waterCube: this.hittingWater, obstacle: this });

        this.updateOBBs();

    }

    tickMoving(delta) {

        const velocity = this.frictionCoefficient / this.weight;
        const dist = velocity * delta;

        this.movingTick({ dist, obstacle: this });

        this.updateOBBs();

    }

    /**
     * tick can be inherited and implemented by children
     */
    tick(delta, elapsed) {

        for (const effectMaterial of this.effectMaterials) {

            effectMaterial.wrapper.tick(delta, elapsed);

        }

    }

    // Rapier physics function
    rapierInstances = [];
    // events
    onRapierInstanceRemoved;
    onRapierInstanceAdded;

    // can be inherited by children
    addRapierInstances(needClear = true) {

        if (needClear) this.clearRapierInstances();

        const { 
            physics: {
                mass = 0, restitution = 0, friction = 0,
                enableRotations = {},
                enableTranslations = {}
            } = {}
        } = this.specs;
        const boxGeometryDesc = new GeometryDesc({ type: BOX_GEOMETRY, width: this.width, depth: this.depth, height: this.height });
        const boxMeshDesc = new MeshDesc(boxGeometryDesc);

        boxMeshDesc.name = `${this.name}_box_mesh_desc`;
        boxMeshDesc.userData.physics.mass = mass;
        boxMeshDesc.userData.physics.restitution = restitution;
        boxMeshDesc.userData.physics.friction = friction;
        this.group.userData.physics = {
            enableRotations, enableTranslations
        }

        this.rapierInstances.push(boxMeshDesc);

    }

    clearRapierInstances() {

        this.rapierInstances.length = 0;

    }

    syncRapierWorld(force = false) {
        
        if (this.rapierInstances.length > 0) {

            if (force || !this.onRapierInstanceRemoved || !this.onRapierInstanceAdded) {

                const { body } = this.group.userData.physics;
                if (body) {

                    this.group.updateWorldMatrix(true, false);
                    this.group.matrixWorld.decompose(_v1, _q1, _v2);
                    body.setTranslation(_v1);
                    body.setRotation(_q1);

                }
                
            } else if (this.onRapierInstanceRemoved && this.onRapierInstanceAdded) {

                this.onRapierInstanceRemoved(this);
                this.addRapierInstances();
                this.onRapierInstanceAdded(this);

            }

        }

    }

    setNextKinematicTransform() {

        if (this.rapierInstances.length > 0) {

            const { body } = this.group.userData.physics;
            if (body) {

                this.group.updateWorldMatrix(true, false);
                this.group.matrixWorld.decompose(_v1, _q1, _v2);
                body.setNextKinematicTranslation(_v1);
                body.setNextKinematicRotation(_q1);

            }

        }

    }

    // can be inherited by children
    onRapierUpdated() {

        this.updateOBBs();

    }

    clearRapierEvents() {

        this.onRapierInstanceRemoved = undefined;
        this.onRapierInstanceAdded = undefined;

    }

}

export { ObstacleBase };