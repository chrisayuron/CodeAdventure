import { BLOCK, WATER_LEVEL, BLOCK_SIZE } from './blocks.js';

export const GRAVITY = -25;
export const JUMP_SPEED = 5.5;
export const MOVE_SPEED = 5.5;
export const PL_W = 0.6 * BLOCK_SIZE;
export const PL_H = 1.7 * BLOCK_SIZE;
export const PL_EYE = 1.55 * BLOCK_SIZE;

const _fw = new THREE.Vector3();
const _rt = new THREE.Vector3();
const _mv = new THREE.Vector3();

export class Player {
    constructor(camera) {
        this.camera = camera;
        this.position = new THREE.Vector3(0, 0, 0);
        this.velocity = new THREE.Vector3(0, 0, 0);
        this.yaw = 0;
        this.pitch = 0;
        this.onGround = false;
        this.locked = false;
    }

    isColliding(world, x, y, z) {
        const hw = PL_W / 2;
        const bx0 = Math.floor((x - hw) / BLOCK_SIZE + 0.5);
        const bx1 = Math.floor((x + hw) / BLOCK_SIZE + 0.5);
        const by0 = Math.floor(y / BLOCK_SIZE + 0.5);
        const by1 = Math.floor((y + PL_H) / BLOCK_SIZE + 0.5);
        const bz0 = Math.floor((z - hw) / BLOCK_SIZE + 0.5);
        const bz1 = Math.floor((z + hw) / BLOCK_SIZE + 0.5);
        for (let bx = bx0; bx <= bx1; bx++)
            for (let by = by0; by <= by1; by++)
                for (let bz = bz0; bz <= bz1; bz++) {
                    const b = world.getBlock(bx, by, bz);
                    if (b !== BLOCK.AIR && b !== BLOCK.WATER) return true;
                }
        return false;
    }

    isInWater(world) {
        const hw = PL_W / 2;
        const cx = Math.floor(this.position.x / BLOCK_SIZE + 0.5);
        const cy = Math.floor((this.position.y + PL_EYE * 0.5) / BLOCK_SIZE + 0.5);
        const cz = Math.floor(this.position.z / BLOCK_SIZE + 0.5);
        for (let dx = -1; dx <= 1; dx++)
            for (let dz = -1; dz <= 1; dz++)
                if (world.getBlock(cx + dx, cy, cz + dz) === BLOCK.WATER) return true;
        return false;
    }

    handleMouse(dx, dy) {
        if (!this.locked) return;
        this.yaw -= dx * 0.002;
        this.pitch -= dy * 0.002;
        this.pitch = Math.max(-Math.PI / 2 + 0.01, Math.min(Math.PI / 2 - 0.01, this.pitch));
    }

    move(world, dx, dz, jump, dt) {
        if (!this.locked) return;
        _fw.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
        _rt.set(-_fw.z, 0, _fw.x);
        _mv.set(0, 0, 0);
        _mv.addScaledVector(_fw, dz);
        _mv.addScaledVector(_rt, dx);
        const inWater = this.isInWater(world);
        const speed = inWater ? MOVE_SPEED * 0.7 : MOVE_SPEED;
        if (_mv.length() > 0) _mv.normalize().multiplyScalar(speed);
        this.velocity.x = _mv.x;
        this.velocity.z = _mv.z;
        const grav = inWater ? GRAVITY * 0.3 : GRAVITY;
        this.velocity.y += grav * dt;
        if (jump) {
            if (inWater) {
                this.velocity.y = Math.max(this.velocity.y, JUMP_SPEED * 0.9);
                this.onGround = false;
            } else if (this.onGround) {
                this.velocity.y = JUMP_SPEED;
                this.onGround = false;
            }
        }
        if (inWater) {
            this.velocity.y *= 0.92;
        }

        let nx = this.position.x + this.velocity.x * dt;
        let ny = this.position.y + this.velocity.y * dt;
        let nz = this.position.z + this.velocity.z * dt;

        let cx = this.isColliding(world, nx, this.position.y, this.position.z);
        let cz = this.isColliding(world, this.position.x, this.position.y, nz);
        const cy = this.isColliding(world, this.position.x, ny, this.position.z);

        // auto-step: climb 1 block without jumping (Mini World behavior)
        const canStep = this.onGround || (inWater && jump);
        if ((cx || cz) && canStep && this.velocity.y <= 0) {
            const stepY = this.position.y + BLOCK_SIZE;
            const stepClearX = cx ? !this.isColliding(world, nx, stepY, this.position.z) : true;
            const stepClearZ = cz ? !this.isColliding(world, this.position.x, stepY, nz) : true;
            const stepClearHead = !this.isColliding(world, this.position.x, stepY, this.position.z);
            if (stepClearHead) {
                if (cx && stepClearX) {
                    ny = stepY;
                    this.velocity.y = 0;
                    cx = false;
                }
                if (cz && stepClearZ) {
                    ny = stepY;
                    this.velocity.y = 0;
                    cz = false;
                }
            }
        }

        if (cx) { this.velocity.x = 0; nx = this.position.x; }
        if (cy) { if (this.velocity.y < 0) this.onGround = true; this.velocity.y = 0; ny = this.position.y; }
        if (cz) { this.velocity.z = 0; nz = this.position.z; }

        const cf = this.isColliding(world, nx, ny, nz);
        if (cf) {
            if (!this.isColliding(world, nx, this.position.y, nz)) ny = this.position.y;
            else { nx = this.position.x; nz = this.position.z; }
        }

        this.position.set(nx, ny, nz);
        if (this.position.y < -10 * BLOCK_SIZE) { this.position.y = 40 * BLOCK_SIZE; this.velocity.set(0, 0, 0); }

        this.camera.position.copy(this.position);
        this.camera.position.y += PL_EYE;
        this.camera.rotation.set(this.pitch, this.yaw, 0, 'YXZ');
    }
}
