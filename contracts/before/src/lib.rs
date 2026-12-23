//! Version 1 of the fixture interface. `knob-after` is the "upgrade" of it.
#![no_std]

use soroban_sdk::{contract, contractimpl, contracttype, Env};

/// What the contract understood the caller to mean.
#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Band {
    pub ceiling: u32,
    pub floor: u32,
}

#[contract]
pub struct Knobs;

#[contractimpl]
impl Knobs {
    pub fn set_band(_env: Env, floor: u32, ceiling: u32) -> Band {
        Band { ceiling, floor }
    }

    pub fn tip(_env: Env, base: u32, bonus: u32) -> u32 {
        base.saturating_add(bonus)
    }

    pub fn width(_env: Env, floor: u32, ceiling: u32) -> u32 {
        ceiling.saturating_sub(floor)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn positional_call_means_floor_then_ceiling() {
        let env = Env::default();
        let client = KnobsClient::new(&env, &env.register(Knobs, ()));
        assert_eq!(client.set_band(&2, &9), Band { floor: 2, ceiling: 9 });
    }
}
