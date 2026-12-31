import { Vector3 } from 'three';
// import { Logger } from '../../systems/Logger';
import EventEmitter from '../../systems/EventEmitter';

const COOLING_TIME = .4;
// const DEBUG = true;

const _v1 = new Vector3();
const _v2 = new Vector3();

class Moveable2D extends EventEmitter {

    #movingLeft = false;
    #movingRight = false;
    #movingForward = false;
    #movingBackward = false;
    #accelerate = false;
    #jump;
    #melee;
    #interact;
    #gunPoint;
    #shoot;
    #nextAimTarget;
    #hurt;
    #die;

    #g = 9.8;
    #fallingTime = 0;
    #isFalling = true;

    #isQuickTuring = false;
    #turingRad = 0;
    #coolingT = COOLING_TIME;
    #quickTuringOver = false;

    #isAimTurning = false;
    #isAimTurnOver = false;
    #aimingRad = 0;
    #aimingRadStep = 0;
    #aimingTime = 0;
    _shootInQueue = false;

    //#logger = new Logger(DEBUG, 'Moveable2D');

    constructor() {

        super();

    }

    movingLeft(val) {
        this.#movingLeft = val;
        // this.#logger.log(`[moveable2D]:movingLeft ${this.#movingLeft}`);
    }

    movingRight(val) {
        this.#movingRight = val;
        // this.#logger.log(`movingRight ${this.#movingRight}`);
    }

    movingForward(val) {
        this.#movingForward = val;
        // this.#logger.log(`movingForward ${this.#movingForward}`);
    }

    movingBackward(val) {
        this.#movingBackward = val;
        // this.#logger.log(`movingBackward ${this.#movingBackward}`);
    }

    accelerate(val) {
        this.#accelerate = val;
        // this.#logger.log(`accelerate ${this.#accelerate}`);
    }

    jump(val) {
        this.#jump = val;
        // this.#logger.log(`jump ${this.#jump}`);
    }

    melee(val) {
        this.#melee = val;
        // this.#logger.log(`melee ${this.#melee}`);
    }

    gunPoint(val) {
        this.#gunPoint = val;
        // this.#logger.log(`gunPoint ${this.#gunPoint}`);
    }

    shoot(val) {
        this.#shoot = val;
        // this.#logger.log(`shoot ${this.#shoot}`);
    }

    nextAimTarget(val) {
        this.#nextAimTarget = val;
        // this.#logger.log(`nextAimTarget ${this.#nextAimTarget}`);
    }

    interact(val) {
        this.#interact = val;
        // this.#logger.log(`interact ${this.#interact}`);
    }

    hurt(val) {
        this.#hurt = val;
    }
    
    die(val) {
        this.#die = val;
    }

    // animation state
    get forward() {
        return this.#movingForward;
    }

    get backward() {
        return this.#movingBackward;
    }

    get turningLeft() {
        return this.#movingLeft;
    }

    get turningRight() {
        return this.#movingRight;
    }

    get rotating() {
        return this.turningLeft || this.turningRight;
    }

    get accelerating() {
        return this.#accelerate;
    }

    get meleeing() {
        return this.#melee;
    }

    get gunPointing() {
        return this.#gunPoint;
    }

    get shooting() {
        return this.#shoot;
    }

    get nextAimTargeting() {
        return this.#nextAimTarget;
    }

    get attacking() {
        return this.#melee || this.#gunPoint || this.#shoot;
    }

    get interacting() {
        return this.#interact;
    }

    get hurting() {
        return this.#hurt;
    }

    get dead() {
        return this.#die;
    }
    // animation state

    get stopped() {
        return !this.#movingLeft && !this.#movingRight && !this.#movingForward && !this.#movingBackward;
    }    

    get isForward() {
        return this.isMovingForward || this.isMovingForwardLeft || this.isMovingForwardRight;
    }

    get isBackward() {
        return this.isMovingBackward || this.isMovingBackwardLeft || this.isMovingBackwardRight;
    }

    get isRotating() {
        return this.isTurnClockwise || this.isTurnCounterClockwise;
    }

    get isTurnCounterClockwise() {
        return !this.#interact && !this.#hurt && !this.#die &&
            ((this.#movingLeft && !this.#movingForward && !this.#movingBackward) || (this.#movingLeft && (this.#melee || this.#gunPoint)));
    }

    get isTurnClockwise() {
        return !this.#interact && !this.#hurt && !this.#die &&
            ((this.#movingRight && !this.#movingForward && !this.#movingBackward) || (this.#movingRight && (this.#melee || this.#gunPoint)));
    }

    get isMovingForward() {
        return  this.#movingForward && !this.#movingLeft && !this.#movingRight && !this.isActing;
    }

    get isMovingBackward() {
        return this.#movingBackward && !this.#movingLeft && !this.#movingRight && !this.isActing;
    }

    get isMovingForwardLeft() {
        return this.#movingForward && this.#movingLeft && !this.isActing;
    }

    get isMovingForwardRight() {
        return this.#movingForward && this.#movingRight && !this.isActing;
    }

    get isMovingBackwardLeft() {
        return this.#movingBackward && this.#movingLeft && !this.isActing;
    }

    get isMovingBackwardRight() {
        return this.#movingBackward && this.#movingRight && !this.isActing;
    }

    get isAccelerating() {
        return this.#accelerate;
    }

    get isMeleeing() {
        return this.#melee;
    }

    get isGunReady() {
        return this.#gunPoint && !this.#isAimTurning;;
    }

    get isInteracting() {
        return this.#interact;
    }

    get isClimbing() {
        return this.isMovingForward && this.#jump;
    }

    get isQuickTuring() {
        return this.isMovingBackward && this.#accelerate;
    }

    get isInAir() {
        return this.#isFalling;
    }

    get isActing() {
        return this.#melee || this.#gunPoint || this.#interact || this.#hurt || this.#die;
    }    

    set isInAir(val) {

        this.#isFalling = val;

    }

    resetFallingState() {

        this.#isFalling = false;
        this.#fallingTime = 0;

    }

    fallingTickRaw(params) {

        const { delta } = params;
        const moveVector = new Vector3();
        const now = this.#fallingTime + delta;
        const deltaY = .5 * this.#g * (now ** 2 - this.#fallingTime ** 2);

        this.#isFalling = true;
        this.#fallingTime = now;

        moveVector.set(0, - deltaY, 0);

        return moveVector;
        
    }

    setOnLandPointRaw(params) {

        const { points, $self } = params;

        $self.getWorldPosition(_v1);
        // descending order;
        points.sort((a, b) => {
            return b.y - a.y;
        });

        _v2.copy(points[0]);
        _v2.y += $self.height * .5;

        return new Vector3(0, _v2.y - _v1.y, 0);
        
    }

    /**
     * @param {number} val
     */
    set aimingRad(val) {

        this.#aimingRad = val;

    }

    /**
     * @param {number} val
     */
    set aimingTime(val) {

        this.#aimingTime = val;

    }

    get isAimTurning() {

        return this.#isAimTurning;

    }

    aimTick(params) {

        let result = false;
        const { group, delta, $self } = params;
        const worldY = $self.worldYDirection;
        const aimRad = Math.abs(this.#aimingRad);

        if ((this.#gunPoint || this.#melee)  && !this.#isAimTurnOver) {

            if (!this.#isAimTurning) {

                this.#isAimTurning = true;

            }

            if (this.#aimingRadStep < aimRad) {

                let ang = $self.aimVel * delta;
                                
                if (this.#aimingRadStep + ang >= aimRad) {

                    ang = aimRad - this.#aimingRadStep;

                }

                group.rotateOnWorldAxis(worldY, this.#aimingRad > 0 ? ang : - ang);
                this.#aimingRadStep += ang;
                this.#aimingTime -= delta;
                result = true;

            } else {

                if (this.#aimingTime <= 0 && this.#aimingRadStep === aimRad) {

                    this.#isAimTurnOver = true;
                    this.#isAimTurning = false;

                    if (this._shootInQueue) {

                        this.shoot?.(true);
                        this._shootInQueue = false;

                    }

                } else {

                    this.#aimingTime -= delta;
                    result = true;

                }

            }
            
        }

        if (!this.#gunPoint && !this.#melee && (this.#isAimTurning || this.#isAimTurnOver)) {

            this.resetAimingState($self);

        }

        return result;

    }

    resetAimingState($self) {

        this.#isAimTurnOver = false;
        this.#isAimTurning = false;
        this.#aimingRadStep = 0;
        this.#aimingTime = $self.aimTime;

    }

    stopQuickTurning() {

        this.#isQuickTuring = false;
        this.#quickTuringOver = true;
        this.#turingRad = 0;
        this.#coolingT = COOLING_TIME;

    }

    quickTurnTick(params) {

        let result = false;
        const { group, delta, $self } = params;
        const worldY = $self.worldYDirection;

        if ($self.enableQuickTurn && !this.#quickTuringOver) {

            if (!this.#isQuickTuring && this.isQuickTuring) {

                this.#isQuickTuring = true;

            }
    
            if (this.#isQuickTuring) {

                if (this.#turingRad < Math.PI) {

                    let ang = $self.turnBackVel * delta;

                    if (this.#turingRad + ang >= Math.PI) {

                        ang = Math.PI - this.#turingRad;

                    }

                    group.rotateOnWorldAxis(worldY, - ang);

                    this.#turingRad += ang;
                    
                    result = true;

                }
                
                if (this.#coolingT <= 0) {

                    this.stopQuickTurning();
    
                } else {

                    this.#coolingT -= delta;

                }

            }

        }

        if ((!this.#accelerate || !this.#movingBackward) && this.#quickTuringOver) {

            this.#quickTuringOver = false;

        }

        return result;
    }

    tankmoveTickRaw(params) {

        const { group, R, rotateVel, stoodRotateVel, dist, delta, $self } = params;
        let deltaX, deltaZ;
        const rotateRad = rotateVel * delta;
        const stoodRotateRad = stoodRotateVel * delta;
        const worldY = $self.worldYDirection;
        $self.getWorldPosition(_v1);
        _v2.copy(_v1);

        if(this.#isQuickTuring || this.#isAimTurning) {

            return new Vector3();

        }

        if (this.isMovingForward) {

            _v1.set(0, 0, dist).applyMatrix4(group.matrixWorld);

        } else if (this.isMovingBackward) {

            _v1.set(0, 0, - dist).applyMatrix4(group.matrixWorld);

        } else if (this.isTurnClockwise) {

            group.rotateOnWorldAxis(worldY, - stoodRotateRad);

        } else if (this.isTurnCounterClockwise) {

            group.rotateOnWorldAxis(worldY, stoodRotateRad);

        } else {

            deltaX = R - R * Math.cos(dist / R);
            deltaZ = R * Math.sin(dist / R);

            if (this.isMovingForwardLeft) {

                _v1.set(deltaX, 0, deltaZ).applyMatrix4(group.matrixWorld);
                group.rotateOnWorldAxis(worldY, rotateRad);

            } else if (this.isMovingForwardRight) {

                _v1.set(-deltaX, 0, deltaZ).applyMatrix4(group.matrixWorld);
                group.rotateOnWorldAxis(worldY, - rotateRad);

            } else if (this.isMovingBackwardLeft) {

                _v1.set(deltaX, 0, -deltaZ).applyMatrix4(group.matrixWorld);
                group.rotateOnWorldAxis(worldY, - rotateRad);

            } else if (this.isMovingBackwardRight) {

                _v1.set(-deltaX, 0, -deltaZ).applyMatrix4(group.matrixWorld);
                group.rotateOnWorldAxis(worldY, rotateRad);

            }

        }

        _v1.sub(_v2);

        return new Vector3().set(_v1.x, 0, _v1.z);

    }
    
}

export { Moveable2D };