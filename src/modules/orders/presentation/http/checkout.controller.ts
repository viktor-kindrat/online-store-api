import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  CurrentUser,
  Public,
  type AuthenticatedUser,
} from '../../../identity/public/index.js';
import { OrderLimitsView } from '../../application/results/order-limits-view.js';
import { QuoteView } from '../../application/results/quote-view.js';
import { QuoteCheckoutUseCase } from '../../application/use-cases/quote-checkout.use-case.js';
import { ORDER_LIMITS } from '../../domain/order-limits.js';
import { QuoteCheckoutRequestDto } from './dto/quote-checkout.request.dto.js';

@Controller('checkout')
export class CheckoutController {
  constructor(private readonly quoteCheckout: QuoteCheckoutUseCase) {}

  @Public()
  @Get('limits')
  limits(): OrderLimitsView {
    return { maxSubtotalMinor: ORDER_LIMITS.MAX_SUBTOTAL_MINOR };
  }

  @Post('quote')
  @HttpCode(HttpStatus.OK)
  quote(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: QuoteCheckoutRequestDto,
  ): Promise<QuoteView> {
    return this.quoteCheckout.execute({
      customerId: user.id,
      deliveryMethod: dto.deliveryMethod,
      ...(dto.promoCode !== undefined ? { promoCode: dto.promoCode } : {}),
    });
  }
}
