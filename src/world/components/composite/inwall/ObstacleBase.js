import { Group, MathUtils, Vector3, Quaternion } from 'three';
import { ObstacleMoveable } from '../../movement/ObstacleMoveable';
import { CAMERA_RAY_LAYER, PLAYER_CAMERA_RAY_LAYER, PLAYER_CAMERA_TRANSPARENT_LAYER, TOFU_AIM_LAYER, TOFU_FOCUS_LAYER, BOX_GEOMETRY, PHYSICS_TYPES } from '../../utils/constants';
import { getVisibleMeshes } from '../../utils/objectHelper';
import { Logger } from '../../../systems/Logger';
import { BasicObject } from '../../basic/BasicObject';
import { GeometryDesc, MeshDesc } from '../../Models';
import { GLOBALS } from '../../../systems/globals';
import { EffectMaterialTypes } from '../../effects/EffectMaterials';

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

    walls = [];
    tops = [];
    bottoms = [];
    
    _frontTrigger;
    _backTrigger;
    _leftTrigger;
    _rightTrigger;

    // set to false, will not add to room obstacles, so the physics engine will ignore this object.
    isObstacle = false;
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
        const { isObstacle = false, climbable = false, movable = false, pushable = false, draggable = false } = specs;
        const { canBeIgnored = false } = specs;

        this.name = name;
        this.isObstacle = isObstacle;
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

        for (const topBottom of this.tops.concat(this.bottoms)) {

            if (topBottom.material.isEffectMaterial) this.effectMaterials.push(topBottom.material);

        }

    }

    // can be implemented by children
    updateEffectMaterials() {}

    setPlaneVisible(show) {

        this.walls.forEach(w => w.visible = show);

        this.tops.forEach(t => t.visible = show);

        this.bottoms.forEach(b => b.visible = show);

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

    updateOBBs() {

        this.box?.updateOBB();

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

    }

    onGround() {

        this.onGroundTick({ floor: this.hittingGround, obstacle: this });
        
    }

    onSlope(type = 'normal') {

        const result = this.onSlopeTick({ obstacle: this, type });

        return result;

    }

    onLandPointsAdjust(points) {

        this.setOnLandPoint({ points, obstacle: this });

    }

    onWater() {

        this.onWaterWithAnimeTick({ waterCube: this.hittingWater, obstacle: this });

    }

    tickMoving(delta) {

        const velocity = this.frictionCoefficient / this.weight;
        const dist = velocity * delta;

        this.movingTick({ dist, obstacle: this });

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
    onRapierUpdated() {}

    clearRapierEvents() {

        this.onRapierInstanceRemoved = undefined;
        this.onRapierInstanceAdded = undefined;

    }

}

export { ObstacleBase };